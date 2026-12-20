const request = require('supertest');
const jwt = require('jsonwebtoken');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { parseEnv, resetEnvCache } = require('../../src/config/env');
const { connectDB, disconnectDB } = require('../../src/config/db');
const { createApp } = require('../../src/app');
const { createAuthRateLimiter, createChatRateLimiter } = require('../../src/middleware/rateLimit');
const { toSupermemoryContainerTag } = require('../../src/modules/ai/supermemory');
const User = require('../../src/models/User');
const Assessment = require('../../src/models/Assessment');
const RefreshToken = require('../../src/models/RefreshToken');

describe('Phase 1: Backend correctness, validation, auth, rate limiting, and privacy', () => {
  let mongoServer;
  let app;

  const testSecret = 'a_very_secure_test_jwt_secret_that_is_over_32_chars';

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    process.env.NODE_ENV = 'test';
    process.env.MONGO_URI = mongoServer.getUri();
    process.env.JWT_SECRET = testSecret;
    process.env.REPORT_KEY = 'fa'.repeat(32);
    process.env.GOOGLE_CLIENT_ID = 'test.apps.googleusercontent.com';
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = '';
    process.env.SUPERMEMORY_API_KEY = '';
    process.env.CORS_ORIGINS = 'http://localhost:5173';
    process.env.RATE_LIMIT_AUTH_MAX = '50';
    process.env.RATE_LIMIT_CHAT_MAX = '5';
    resetEnvCache();

    await connectDB(process.env.MONGO_URI);
    app = createApp({
      authRateLimiter: createAuthRateLimiter(100),
      chatRateLimiter: createChatRateLimiter(5),
    });
  });

  afterAll(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  beforeEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Assessment.deleteMany({}),
      RefreshToken.deleteMany({}),
    ]);
  });

  describe('1.1 Environment validation', () => {
    it('fails fast when JWT_SECRET is missing or shorter than 32 chars', () => {
      expect(() =>
        parseEnv({ MONGO_URI: 'mongodb://127.0.0.1:27017/test', JWT_SECRET: 'short' }),
      ).toThrow(/JWT_SECRET/);
    });

    it('fails fast when MONGO_URI is missing', () => {
      expect(() => parseEnv({ JWT_SECRET: testSecret })).toThrow(/MONGO_URI/);
    });

    it('fails fast when CORS_ORIGINS is empty in production', () => {
      expect(() =>
        parseEnv({
          NODE_ENV: 'production',
          MONGO_URI: 'mongodb://127.0.0.1:27017/test',
          JWT_SECRET: testSecret,
          CORS_ORIGINS: '',
        }),
      ).toThrow(/CORS_ORIGINS/);
    });
  });

  describe('1.2 Request validation and single error envelope', () => {
    it('rejects invalid registration email, short password, and unknown fields', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Asha',
        email: 'not-an-email',
        password: '123',
        userId: 'attacker-id',
      });

      expect(res.status).toBe(400);
      expect(res.headers['x-request-id']).toBeTruthy();
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
    });

    it('rejects invalid login input cleanly without raw error messages', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bad',
        password: '',
      });
      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        success: false,
        error: { code: 'VALIDATION_ERROR' },
      });
    });
  });

  describe('1.3 & 1.4 Auth lifecycle, tokens, and rate limiting', () => {
    it('enforces expired and tampered JWT tokens on protected routes', async () => {
      const tampered = jwt.sign(
        { id: '507f1f77bcf86cd799439011' },
        'wrong_secret_key_for_tampering',
      );
      const tamperedRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${tampered}`);
      expect(tamperedRes.status).toBe(401);
      expect(tamperedRes.body.error.code).toBe('UNAUTHORIZED');

      const expired = jwt.sign({ id: '507f1f77bcf86cd799439011' }, testSecret, { expiresIn: -10 });
      const expiredRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${expired}`);
      expect(expiredRes.status).toBe(401);
      expect(expiredRes.body.error.code).toBe('TOKEN_EXPIRED');
    });

    it('registers, logs in, rotates refresh cookie, serves /me, and logs out', async () => {
      const agent = request.agent(app);
      const reg = await agent.post('/api/auth/register').send({
        name: 'Riya Sharma',
        email: 'riya@example.com',
        password: 'password123',
      });
      expect(reg.status).toBe(201);
      expect(reg.body.success).toBe(true);
      expect(reg.body.data.token).toBeTruthy();
      expect(reg.body.data.user.passwordHash).toBeUndefined();

      const meRes = await agent
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.data.token}`);
      expect(meRes.status).toBe(200);
      expect(meRes.body.data.user.email).toBe('riya@example.com');

      const refreshRes = await agent.post('/api/auth/refresh');
      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.data.token).toBeTruthy();

      const logoutRes = await agent.post('/api/auth/logout');
      expect(logoutRes.status).toBe(200);

      const postLogoutRefresh = await agent.post('/api/auth/refresh');
      expect(postLogoutRefresh.status).toBe(401);
    });

    it('accepts legacy bcrypt accounts only after password verification', async () => {
      const email = 'legacy@example.org';
      const password = await require('bcryptjs').hash('legacy7', 4);
      await User.collection.insertOne({ name: 'Legacy', email, password });
      const login = (p) => request(app).post('/api/auth/login').send({ email, password: p });
      expect((await login('wrong')).status).toBe(401);
      expect((await User.findOne({ email })).passwordHash).toBeUndefined();
      const result = await login('legacy7');
      expect(result.status).toBe(200);
      expect(result.text).not.toContain(password);
      expect((await User.findOne({ email })).passwordHash).toBe(password);
    });
    it('rate limits auth routes at configured threshold', async () => {
      const strictApp = createApp({ authRateLimiter: createAuthRateLimiter(3) });
      for (let i = 0; i < 3; i += 1) {
        const res = await request(strictApp)
          .post('/api/auth/login')
          .send({ email: 'nobody@example.com', password: 'wrongpassword' });
        expect(res.status).toBe(401);
      }
      const limited = await request(strictApp)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'wrongpassword' });
      expect(limited.status).toBe(429);
      expect(limited.body.error.code).toBe('RATE_LIMITED');
    });
  });

  describe('1.7, 1.8 & 1.9 Access control, chat isolation, and privacy endpoints', () => {
    it('prevents user A from reading user B history or assessment details', async () => {
      const regA = await request(app).post('/api/auth/register').send({
        name: 'User A',
        email: 'usera@example.com',
        password: 'password123',
      });
      const regB = await request(app).post('/api/auth/register').send({
        name: 'User B',
        email: 'userb@example.com',
        password: 'password123',
      });

      const tokenA = regA.body.data.token;
      const tokenB = regB.body.data.token;

      const createdB = await request(app)
        .post('/api/assessments')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          symptom: 'cold',
          wake_up_time: '07:00',
          sleep_time: '23:00',
        });
      expect(createdB.status).toBe(200);
      const assessmentIdB = createdB.body.data.id;

      const historyA = await request(app)
        .get('/api/assessments')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(historyA.status).toBe(200);
      expect(historyA.body.data.items).toHaveLength(0);

      const fetchBByA = await request(app)
        .get(`/api/assessments/${assessmentIdB}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(fetchBByA.status).toBe(404);
    });

    it('rejects client-supplied userId in /api/chat and derives distinct hashed Supermemory tags', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Chat User',
        email: 'chatuser@example.com',
        password: 'password123',
      });
      const token = reg.body.data.token;

      const unauth = await request(app)
        .post('/api/chat')
        .send({ messages: [{ role: 'user', parts: [{ type: 'text', text: 'hi' }] }] });
      expect(unauth.status).toBe(401);

      const withSpoofedUserId = await request(app)
        .post('/api/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({
          userId: 'victim@example.com',
          messages: [{ role: 'user', parts: [{ type: 'text', text: 'hi' }] }],
        });
      expect(withSpoofedUserId.status).toBe(400);
      expect(withSpoofedUserId.body.error.code).toBe('VALIDATION_ERROR');

      const tagA = toSupermemoryContainerTag('user_id_1');
      const tagB = toSupermemoryContainerTag('user_id_2');
      expect(tagA).not.toBe(tagB);
      expect(tagA).not.toContain('victim');
      expect(tagA).toMatch(/^[a-zA-Z0-9_:-]+$/);
    });

    it('exports and deletes all user data on GET /api/users/me/export and DELETE /api/users/me', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Privacy User',
        email: 'privacy@example.com',
        password: 'password123',
      });
      const token = reg.body.data.token;

      await request(app).post('/api/assessments').set('Authorization', `Bearer ${token}`).send({
        symptom: 'cold',
        wake_up_time: '07:00',
        sleep_time: '23:00',
      });

      const exported = await request(app)
        .get('/api/users/me/export')
        .set('Authorization', `Bearer ${token}`);
      expect(exported.status).toBe(200);
      expect(exported.body.data.user.email).toBe('privacy@example.com');
      expect(exported.body.data.assessments).toHaveLength(1);

      const deleted = await request(app)
        .delete('/api/users/me')
        .set('Authorization', `Bearer ${token}`);
      expect(deleted.status).toBe(200);
      expect(deleted.body.data.deleted).toBe(true);

      const afterDelete = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(afterDelete.status).toBe(404);
    });

    it('supports cursor pagination on GET /api/assessments and rate limits /api/chat', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Cursor User',
        email: 'cursor@example.com',
        password: 'password123',
      });
      const token = reg.body.data.token;

      for (const sym of ['cold', 'cough', 'headache']) {
        await request(app)
          .post('/api/assessments')
          .set('Authorization', `Bearer ${token}`)
          .send({ symptom: sym, wake_up_time: '07:00', sleep_time: '23:00' });
      }

      const page1 = await request(app)
        .get('/api/assessments?limit=2')
        .set('Authorization', `Bearer ${token}`);
      expect(page1.status).toBe(200);
      expect(page1.body.data.items).toHaveLength(2);
      expect(page1.body.data.nextCursor).toBeTruthy();

      const page2 = await request(app)
        .get(`/api/assessments?limit=2&cursor=${encodeURIComponent(page1.body.data.nextCursor)}`)
        .set('Authorization', `Bearer ${token}`);
      expect(page2.status).toBe(200);
      expect(page2.body.data.items).toHaveLength(1);
      expect(page2.body.data.nextCursor).toBeNull();

      // Chat limiter was configured with max=5 in beforeAll; 6th request returns 429
      for (let i = 0; i < 5; i += 1) {
        const res = await request(app)
          .post('/api/chat')
          .set('Authorization', `Bearer ${token}`)
          .send({ messages: [{ role: 'user', parts: [{ type: 'text', text: 'hi' }] }] });
        expect(res.status).toBe(200);
        expect(res.text).toContain('Offline guide');
      }
      const chatLimited = await request(app)
        .post('/api/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ messages: [{ role: 'user', parts: [{ type: 'text', text: 'hi' }] }] });
      expect(chatLimited.status).toBe(429);
      expect(chatLimited.body.error.code).toBe('RATE_LIMITED');
    });
  });

  it('saves quiz and emergency snapshots and isolates chat tools', async () => {
    const api = createApp({ chatRateLimiter: createChatRateLimiter(50) });
    const register = async (name) =>
      (
        await request(api)
          .post('/api/auth/register')
          .send({ name, email: name + '@example.org', password: 'password123' })
      ).body.data;
    const a = await register('Alice'),
      b = await register('Bobby');
    const post = (url, data) =>
      request(api)
        .post('/api/' + url)
        .set('Authorization', 'Bearer ' + a.token)
        .send(data);
    const quiz = await post('prakriti/submit', { answers: Array(20).fill(1) });
    expect(quiz.body.data.result.pitta).toBe(100);
    const snapshot = await post('assessments', {
      symptom: 'cold and chest pain',
      wake_up_time: '09:00',
      sleep_time: '01:00',
    });
    expect(snapshot.body.data.triage.level).toBe('emergency');
    expect(snapshot.body.data.routine).toEqual([]);
    expect(snapshot.body.data.recommendations.remedies).toEqual([]);
    const { toolsFor } = require('../../src/modules/ai/agent');
    expect(
      await toolsFor(b.user.id).getMyRecentAssessments.execute({ limit: 5, userId: a.user.id }),
    ).toEqual([]);
    await User.updateOne({ _id: a.user.id }, { 'preferences.rememberChats': true });
    const response = await post('chat', { messages: [{ role: 'user', content: 'chest pain' }] });
    expect(response.text).toContain('112');
    const url = '/api/conversations/' + response.headers['x-conversation-id'];
    expect(
      (
        await request(api)
          .get(url)
          .set('Authorization', 'Bearer ' + b.token)
      ).status,
    ).toBe(404);
    expect(
      (
        await request(api)
          .get(url)
          .set('Authorization', 'Bearer ' + a.token)
      ).body.data,
    ).toHaveLength(2);
  });

  it('checks Google subject and verified email without silently linking accounts', async () => {
    const { googleUser } = require('../../src/modules/auth/google');
    const mock = (sub, verified = true) => ({
      verifyIdToken: async ({ audience }) => {
        expect(audience).toBe('test.apps.googleusercontent.com');
        return {
          getPayload: () => ({ sub, email: 'googletest@example.org', email_verified: verified }),
        };
      },
    });
    await expect(googleUser('fixture', mock('1', false))).rejects.toMatchObject({
      statusCode: 401,
    });
    const user = await googleUser('fixture', mock('1'));
    expect((await googleUser('fixture', mock('1'))).id).toBe(user.id);
    await expect(googleUser('fixture', mock('2'))).rejects.toMatchObject({ statusCode: 409 });
  });
  it('isolates encrypted reports and meal plans and routes worsening symptoms to a doctor', async () => {
    const account = async (name) =>
      (
        await request(app)
          .post('/api/auth/register')
          .send({ name, email: name + '@example.org', password: 'password123' })
      ).body.data;
    const a = await account('First'),
      b = await account('Second');
    const call = (who, method, url) =>
      request(app)
        [method]('/api/' + url)
        .set('Authorization', 'Bearer ' + who.token);
    const bytes = Buffer.from('%PDF-1.4 synthetic report');
    const upload = (data) =>
      call(a, 'post', 'reports').set('Content-Type', 'application/pdf').send(data);
    expect((await upload(Buffer.from('invalid'))).status).toBe(400);
    const result = await upload(bytes);
    expect(result.status).toBe(201);
    const id = result.body.data.id;
    const Report = require('../../src/models/Report');
    const stored = await Report.findById(id).select('+encrypted');
    expect(stored.encrypted.equals(bytes)).toBe(false);
    expect((await call(b, 'get', 'reports/' + id)).status).toBe(404);
    expect((await call(b, 'delete', 'reports/' + id)).status).toBe(404);
    expect((await call(a, 'get', 'reports/' + id)).body.equals(bytes)).toBe(true);
    const plan = await call(a, 'put', 'meals').send({
      style: 'Plant-based',
      avoid: ['Peanuts', 'Wheat', 'Soy'],
      seed: 0,
    });
    expect(plan.body.data.days).toHaveLength(7);
    expect(JSON.stringify(plan.body.data.days)).not.toMatch(
      /peanut|wheat|tofu|paneer|chicken|egg/i,
    );
    expect((await call(b, 'get', 'meals')).body.data).toBeNull();
    const assessment = await call(a, 'post', 'assessments').send({
      symptom: 'cold',
      course: 'worse',
      wake_up_time: '07:00',
      sleep_time: '23:00',
    });
    expect(assessment.body.data.triage.level).toBe('see_doctor');
    expect(assessment.body.data.routine).toEqual([]);
    await call(a, 'delete', 'users/me');
    expect(await Report.findById(id)).toBeNull();
  });

  it('distinguishes Render liveness from database readiness', async () => {
    let ready = false;
    const renderApp = createApp({ behindProxy: true, databaseReady: () => ready });
    await request(renderApp).get('/live').expect(200);
    await request(renderApp).get('/api/health').expect(503);
    await request(renderApp).get('/api/auth/providers').expect(200);
    await request(renderApp).post('/api/auth/register').send({}).expect(503);
    ready = true;
    await request(renderApp).get('/api/health').expect(200);
  });
});
