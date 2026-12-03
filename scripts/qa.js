const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const OUT = path.join(__dirname, '..', 'qa');

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const errors = [];

  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(`PAGEERROR: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`CONSOLE: ${message.text()}`);
  });

  await page.goto('http://127.0.0.1:8082', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: path.join(OUT, '09-assistant-initial.png') });

  await page.getByLabel('Open sidebar').first().click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, '25-bot-drawer.png') });
  await page.getByLabel('Close sidebar').last().click();
  await page.waitForTimeout(350);

  const tab = async (name) => {
    const roleTab = page.getByRole('tab', { name });
    if (await roleTab.count()) await roleTab.first().click();
    else await page.getByText(name, { exact: true }).last().click();
    await page.waitForTimeout(550);
  };

  await tab('Today');
  await page.screenshot({ path: path.join(OUT, '10-today.png') });

  await tab('Luma');
  await page.screenshot({ path: path.join(OUT, '11-assistant.png') });

  const chatInput = page.locator('textarea').last();
  await chatInput.fill('Block focus time tomorrow at 9am');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1600);
  await page.screenshot({ path: path.join(OUT, '12-assistant-event.png') });

  await chatInput.fill('Plan my afternoon');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(OUT, '13-assistant-plan.png') });

  await tab('Calendar');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(OUT, '14-calendar.png') });

  await page.getByRole('button', { name: 'New event' }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, '15-event-sheet.png') });
  await page.getByPlaceholder('e.g. Coffee with Sam').fill('QA sync');
  await page.getByRole('button', { name: 'Add to calendar' }).click();
  await page.waitForTimeout(900);

  await tab('Tasks');
  await page.getByRole('button', { name: 'New task' }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, '16-task-sheet.png') });
  await page.getByPlaceholder('e.g. Review the launch plan').fill('Test QA task');
  await page.getByRole('button', { name: 'Add task' }).click();
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT, '17-tasks-updated.png') });
  const checkbox = page.getByRole('checkbox', { name: /Test QA task/ }).first();
  if (await checkbox.count()) {
    await checkbox.click();
    await page.waitForTimeout(450);
  }

  await tab('Today');
  await page.getByLabel('Open settings').first().click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(OUT, '18-settings.png') });
  await page.getByRole('button', { name: 'Done' }).click();
  await page.waitForTimeout(400);

  await page.getByText('Start a focus session', { exact: false }).first().click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(OUT, '19-focus.png') });
  await page.getByLabel('Close focus session').click();
  await page.waitForTimeout(400);

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);
  await page.getByRole('tab', { name: 'Tasks' }).first().click();
  await page.waitForTimeout(500);
  const persistedText = await page.locator('body').innerText();
  if (!persistedText.includes('Test QA task')) {
    errors.push('PERSISTENCE: Test QA task was not present after reload.');
  }
  const manifest = await page.evaluate(async () => {
    const response = await fetch('/manifest.webmanifest');
    return { ok: response.ok, json: await response.json() };
  });
  if (!manifest.ok || manifest.json.short_name !== 'Luma') {
    errors.push('PWA: manifest did not load correctly.');
  }

  const desktopText = await page.locator('body').innerText();
  fs.writeFileSync(path.join(OUT, 'desktop-text.txt'), desktopText);

  // Mobile viewport
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const mp = await mobile.newPage();
  mp.on('pageerror', (error) => errors.push(`MOBILE PAGEERROR: ${error.message}`));
  mp.on('console', (message) => {
    if (message.type() === 'error') errors.push(`MOBILE CONSOLE: ${message.text()}`);
  });
  await mp.goto('http://127.0.0.1:8082', { waitUntil: 'networkidle' });
  await mp.waitForTimeout(1800);
  const mtab = async (name) => {
    await mp.getByRole('tab', { name }).first().click();
    await mp.waitForTimeout(550);
  };
  await mtab('Today');
  await mp.screenshot({ path: path.join(OUT, '20-mobile-today.png') });
  const overflow = await mp.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    scrollHeight: document.documentElement.scrollHeight,
    innerHeight: window.innerHeight,
  }));

  await mtab('Tasks');
  await mp.screenshot({ path: path.join(OUT, '21-mobile-tasks.png') });
  await mtab('Calendar');
  await mp.screenshot({ path: path.join(OUT, '22-mobile-calendar.png') });
  await mtab('Luma');
  await mp.screenshot({ path: path.join(OUT, '23-mobile-assistant.png') });
  await mp.locator('textarea').last().fill('What matters most?');
  await mp.keyboard.press('Enter');
  await mp.waitForTimeout(1400);
  await mp.screenshot({ path: path.join(OUT, '24-mobile-assistant-reply.png') });

  await mp.getByLabel('Open sidebar').first().click();
  await mp.waitForTimeout(500);
  await mp.screenshot({ path: path.join(OUT, '26-mobile-drawer.png') });

  fs.writeFileSync(path.join(OUT, 'errors-3.txt'), errors.join('\n'));
  fs.writeFileSync(path.join(OUT, 'overflow.json'), JSON.stringify(overflow, null, 2));
  console.log('OVERFLOW', overflow);
  console.log('ERRORS', errors.length ? errors : '(none)');
  console.log('TEXT END:', desktopText.slice(-800));
  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
