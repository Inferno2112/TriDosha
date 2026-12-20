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
    await go('signup');
    await page.getByPlaceholder('Full Name').fill('Smoke Tester');
    await page.getByPlaceholder('Email').fill('smoke-' + crypto.randomUUID() + '@example.org');
    await page.locator('input[type=password]').fill(crypto.randomUUID());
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
    await go('chat');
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
