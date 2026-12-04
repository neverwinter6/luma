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

  const login = async (target) => {
    const email = target.getByPlaceholder('you@work.com');
    if (!(await email.count())) return false;
    const testEmail = process.env.LUMA_TEST_EMAIL;
    const testPassword = process.env.LUMA_TEST_PASSWORD;
    if (!testEmail || !testPassword) {
      throw new Error('Auth is enabled but LUMA_TEST_EMAIL/LUMA_TEST_PASSWORD are not set.');
    }
    await target.screenshot({ path: path.join(OUT, '08-auth.png') });
    await email.fill(testEmail);
    await target.getByPlaceholder('Your password').fill(testPassword);
    await target.getByRole('button', { name: 'Sign in' }).last().click();
    await target.waitForTimeout(2500);
    return true;
  };

  await login(page);
  await page.screenshot({ path: path.join(OUT, '09-assistant-initial.png') });

  const tab = async (name) => {
    const roleTab = page.getByRole('tab', { name });
    if (await roleTab.count()) {
      await roleTab.first().click();
    } else {
      const sidebarLink = page.getByLabel(`Open ${name}`);
      if (await sidebarLink.count()) await sidebarLink.first().click();
      else await page.getByText(name, { exact: true }).last().click();
    }
    await page.waitForTimeout(550);
  };

  await tab('Today');
  await page.screenshot({ path: path.join(OUT, '10-today.png') });

  await tab('Luma');
  await page.screenshot({ path: path.join(OUT, '11-assistant.png') });

  await page.getByLabel('Open settings').first().click();
  await page.waitForTimeout(400);
  await page.getByText('On-device', { exact: true }).click();
  await page.getByLabel('Close settings').first().click();
  await page.waitForTimeout(350);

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

  await page.getByText('Design review', { exact: true }).click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(OUT, '28-calendar-links.png') });
  const downloadPromise = page.waitForEvent('download', { timeout: 8000 }).catch(() => null);
  await page.getByRole('button', { name: 'Add to Apple Calendar' }).click();
  const icsDownload = await downloadPromise;
  if (!icsDownload || !icsDownload.suggestedFilename().endsWith('.ics')) {
    errors.push('CALENDAR: Apple Calendar did not produce an .ics download.');
  } else {
    console.log('CALENDAR_ICS', icsDownload.suggestedFilename());
  }
  await page.getByLabel('Close').last().click();
  await page.waitForTimeout(400);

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

  await tab('Luma');
  await page.evaluate(() => {
    class FakeRecognition {
      start() {
        this.onstart?.();
        setTimeout(() => {
          const result = [{ transcript: 'Add a task to call Sam tomorrow at 10am' }];
          result.isFinal = true;
          this.onresult?.({ resultIndex: 0, results: [result] });
          this.onend?.();
        }, 200);
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    }
    window.SpeechRecognition = FakeRecognition;
    window.webkitSpeechRecognition = FakeRecognition;
  });
  await page.getByLabel('Start voice input').click();
  await page.waitForTimeout(1800);
  await page.screenshot({ path: path.join(OUT, '27-voice-note.png') });

  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1400);
  await tab('Tasks');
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
  const mobileEmail = mp.getByPlaceholder('you@work.com');
  if (await mobileEmail.count()) {
    const testEmail = process.env.LUMA_TEST_EMAIL;
    const testPassword = process.env.LUMA_TEST_PASSWORD;
    if (!testEmail || !testPassword) {
      throw new Error('Auth is enabled but LUMA_TEST_EMAIL/LUMA_TEST_PASSWORD are not set.');
    }
    await mobileEmail.fill(testEmail);
    await mp.getByPlaceholder('Your password').fill(testPassword);
    await mp.getByRole('button', { name: 'Sign in' }).last().click();
    await mp.waitForTimeout(2300);
  }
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
  await mp.getByLabel('Open settings').first().click();
  await mp.waitForTimeout(400);
  await mp.getByText('On-device', { exact: true }).click();
  await mp.getByLabel('Close settings').first().click();
  await mp.waitForTimeout(300);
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
