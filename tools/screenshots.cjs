const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

(async () => {
  const port = Number(process.env.SCREENSHOT_PORT || 4175);
  const server = spawn(process.execPath, [path.join(__dirname, 'serve.cjs'), 'dist'], { env: { ...process.env, PORT: String(port) }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
  let browser;
  try {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.once('exit', code => reject(new Error(`Preview exited: ${code}`)));
      server.stdout.once('data', resolve);
    });
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const directory = path.resolve(__dirname, '../docs/screenshots');
    await fs.mkdir(directory, { recursive: true });
    for (const [label, viewport] of [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }]]) {
      await page.setViewportSize(viewport);
      for (const name of ['index', 'characters', 'gallery']) {
        await page.goto(`http://127.0.0.1:${port}/TLoU-Web/${name}.html`);
        await page.waitForLoadState('networkidle');
        await page.evaluate(async () => {
          await document.fonts.ready;
          // Trigger below-the-fold lazy loading before taking the full-page image.
          document.querySelectorAll('img').forEach(image => { image.loading = 'eager'; });
          await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
        });
        await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {}))));
        await page.screenshot({ path: path.join(directory, `${name}-${label}.jpg`), fullPage: true, type: 'jpeg', quality: 85 });
        if (name === 'index' && label === 'mobile') {
          await page.locator('.burger-btn').click();
          await page.screenshot({ path: path.join(directory, 'menu-mobile.jpg'), type: 'jpeg', quality: 85 });
          await page.keyboard.press('Escape');
        }
        if (name !== 'index') {
          const type = name === 'characters' ? 'character' : 'gallery';
          await page.locator(`.${type}-open`).first().click();
          await page.waitForLoadState('networkidle');
          await page.locator('dialog .viewer-picture img').evaluate(img=>img.decode());
          await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {}))));
          await page.screenshot({ path: path.join(directory, `${type}-dialog-${label}.jpg`), type: 'jpeg', quality: 85 });
        }
      }
    }
    console.log('Saved eleven screenshots in docs/screenshots.');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
