const { chromium } = require('playwright');
const assert = require('node:assert/strict');
async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({
    viewport: { width: 360, height: 800 },
    reducedMotion: 'reduce',
  });
  page.setDefaultTimeout(7000);
  page.on('pageerror', (e) => console.error(e.message));
  const go = (path) => page.goto('http://localhost:5173/' + path);
  let token;
  page.on('response', async (response) => {
    if (response.url().endsWith('/auth/register') && response.ok())
      token = (await response.json()).data.token;
  });
  try {
    await go('');
    await page.getByText('Create your journal').click();
    await page.getByPlaceholder('Full Name').fill('Smoke Tester');
    const email = 'smoke-' + crypto.randomUUID() + '@example.org',
      password = crypto.randomUUID();
    await page.getByPlaceholder('Email').fill(email);
    await page.locator('#password').fill(password);
    await page.locator('[name=confirm]').fill(password);
    await page.locator('button[type=submit]').click();
    await page.waitForURL('**/dashboard');
    await go('settings');
    await page.getByText('Log out', { exact: true }).click();
    await page.waitForURL('**/login');
    await page.getByPlaceholder('Email').fill(email);
    await page.locator('input[type=password]').fill(password);
    await page.locator('button[type=submit]').click();
    await page.waitForURL('**/dashboard');
    await page.getByText(/Explore your Prakriti/).click();
    for (let i = 1; i <= 20; i++) {
      await page.getByText(new RegExp('^' + i + ' / 20')).waitFor();
      await page.locator('main button.block').first().click();
    }
    await page.getByText('Retake quiz').waitFor();
    await go('assessment');
    await page.locator('#symptom-input').fill('cold and cough');
    await page.locator('button[type=submit]').click();
    await page.locator('[name=self_severity]').selectOption('2');
    await page.locator('button[type=submit]').click();
    await page.locator('[name=sleep_time]').fill('01:00');
    await page.locator('button[type=submit]').click();
    await page.getByText(/00:30 Next day/).waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= 360));
    await go('history');
    await page.getByText('View Guidance').first().click();
    await page.getByText(/00:30 Next day/).waitFor();
    await go('dashboard');
    await page.locator('.recharts-surface').first().waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= 360));
    await go('meals');
    await page.getByText('Create my meal plan').click();
    await page.getByText('Saved · Vegetarian').waitFor();
    await page.getByRole('button', { name: 'Monday' }).click();
    await page.getByText('Vegetable poha with peas').waitFor();
    await go('reports');
    await page.locator('input[type=file]').setInputFiles({
      name: 'example.pdf',
      mimeType: 'application/pdf',
      buffer: Buffer.from('%PDF-1.4 synthetic'),
    });
    await page.getByRole('button', { name: 'Upload report' }).click();
    await page.getByText('Report saved.').waitFor();
    const received = page.waitForEvent('download');
    await page.getByLabel('Download example.pdf').click();
    assert.equal((await received).suggestedFilename(), 'example.pdf');
    page.once('dialog', (d) => d.accept());
    await page.getByLabel('Delete example.pdf').click();
    await page.getByText('Report deleted.').waitFor();
    await go('assessment');
    await page.locator('#symptom-input').fill('chest pain');
    await page.locator('button[type=submit]').click();
    await page.getByRole('link', { name: 'Call 112 in India' }).waitFor();
    await go('chat');
    if (process.env.TEST_OFFLINE) {
      await page.locator('textarea').fill('What are the three doshas?');
      await page.locator('textarea').press('Enter');
      await page.getByText(/three traditional doshas/).waitFor();
    }
    await page.locator('textarea').fill('chest pain');
    await page.locator('textarea').press('Enter');
    await page.getByText(/112/).first().waitFor();
    console.log(
      'Mobile signup, quiz, overnight assessment, snapshot history and emergency chat passed',
    );
  } finally {
    if (token) {
      const cleanup = await page.request.delete('http://localhost:5173/api/users/me', {
        headers: { Authorization: 'Bearer ' + token },
      });
      assert(cleanup.ok(), 'Temporary user cleanup failed');
    }
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
