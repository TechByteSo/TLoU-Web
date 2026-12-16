const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;

test('navigation remains reachable with enlarged text above the mobile breakpoint', async ({ page }) => {
  await page.setViewportSize({ width: 769, height: 1024 });
  for (const file of ['index.html', 'characters.html', 'gallery.html', '404.html']) {
    await page.goto(file);
    await page.evaluate(() => document.fonts.ready);
    for (const size of [24, 32]) {
      await page.addStyleTag({ content: `html { font-size: ${size}px !important; }` });
      for (const link of await page.locator('.mainMenu ul a').all()) {
        await expect(link).toBeInViewport({ ratio: 1 });
        const bounds = await link.boundingBox();
        expect(bounds.x).toBeGreaterThanOrEqual(0);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(769);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect.poll(async () => page.locator('header').evaluate(el => el.getBoundingClientRect().bottom)
        .then(async bottom => bottom <= await page.locator('main').evaluate(el => el.getBoundingClientRect().top + scrollY + 1))).toBe(true);
    }
  }
});

test('404 mobile menu displays both social icons', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('404.html');
  await page.locator('.burger-btn').click();
  for (const name of ['Telegram', 'GitHub']) {
    const icon = page.locator('.menu-social').getByRole('link', { name });
    await expect(icon.locator('svg path')).toBeVisible();
    expect(await icon.locator('svg').evaluate(el => getComputedStyle(el).fill)).toBe('rgb(255, 255, 255)');
  }
  await page.keyboard.press('Escape');
  await expect(page.locator('.burger-btn')).toBeFocused();
});

test('character close button stays clickable after scrolling every biography', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[320, 568], [360, 780], [568, 320], [768, 1024], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await page.goto('characters.html');
    for (const opener of await page.locator('.character-open').all()) {
      await opener.click();
      const dialog = page.locator('dialog');
      await expect(dialog.locator('.viewer-picture')).not.toHaveAttribute('aria-busy', 'true');
      const body = dialog.locator('.modal-body');
      await body.focus();
      await page.keyboard.press('End');
      await expect.poll(() => body.evaluate(el => el.scrollTop + el.clientHeight >= el.scrollHeight - 1)).toBe(true);
      const close = dialog.locator('[data-close]');
      await expect(close).toBeInViewport({ ratio: 1 });
      expect(await close.evaluate(el => {
        const r = el.getBoundingClientRect();
        const target = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return el === target || el.contains(target);
      })).toBe(true);
      await close.click();
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
    }
  }
});

for (const width of [320, 390, 768, 1024, 1280]) {
  test(`pages fit at ${width}px and load without errors`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
    for (const name of ['index.html', 'characters.html', 'gallery.html', '404.html']) {
      await page.goto(name);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('h1')).toBeVisible();
      await page.evaluate(async () => { await document.fonts.ready; window.scrollTo(0, document.body.scrollHeight); });
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('main img')].filter(img => img.offsetHeight && (!img.complete || !img.naturalWidth)).length)).toBe(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(await page.locator('header').evaluate(el => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(await page.locator('main').evaluate(el => el.getBoundingClientRect().top + scrollY + 0.5));
    }
    expect(errors).toEqual([]);
  });
}

for (const [file, selector, total] of [['characters.html', '.character-open', 5], ['gallery.html', '.gallery-open', 15]]) {
  test(`${file}: keyboard, wraparound, rapid reopen, focus and resize`, async ({ page }) => {
    await page.goto(file);
    await page.waitForLoadState('networkidle');
    const opener = page.locator(selector).first();
    await opener.focus();
    await page.keyboard.press('Enter');
    const dialog = page.locator('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('[data-close]')).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(dialog.locator('#currentImage')).toHaveText(String(total));
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(opener).toBeFocused();
    await opener.click();
    await page.keyboard.press('ArrowRight');
    for (const width of [390, 768, 1024]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(dialog.locator('#currentImage')).toHaveText('2');
      await expect(dialog.locator('.viewer-frame:not(.viewer-frame--pending):not(.viewer-frame--outgoing) img')).toBeVisible();
      await expect(dialog.locator('.prev-btn')).toBeHidden();
      await expect(dialog.locator('.next-btn')).toBeHidden();
    }
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
    }
    await dialog.locator('[data-close]').click();
    await expect(opener).toBeFocused();
  });

  test(`${file}: tap, horizontal swipe, vertical gesture and touchcancel`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(file);
    await page.locator(selector).first().click();
    const picture = page.locator('dialog .viewer-picture');
    async function gesture(endX, endY, cancel = false) {
      await picture.evaluate((el, args) => {
        // Firefox desktop does not expose the Touch constructor. Dispatch the same
        // handler payload there; Chromium uses real TouchEvent objects.
        function dispatch(type, touch, touches) {
          if (typeof Touch === 'function') {
            const point = new Touch(touch);
            el.dispatchEvent(new TouchEvent(type, { touches: touches ? [point] : [], changedTouches: [point], bubbles: true }));
          } else {
            const event = new Event(type, { bubbles: true });
            Object.defineProperties(event, { touches: { value: touches ? [touch] : [] }, changedTouches: { value: [touch] } });
            el.dispatchEvent(event);
          }
        }
        dispatch('touchstart', { identifier: 1, target: el, clientX: 200, clientY: 200 }, true);
        dispatch(args.cancel ? 'touchcancel' : 'touchend', { identifier: 1, target: el, clientX: args.endX, clientY: args.endY }, false);
      }, { endX, endY, cancel });
    }
    await gesture(200, 200);
    await expect(page.locator('dialog #currentImage')).toHaveText('1');
    await gesture(100, 400);
    await expect(page.locator('dialog #currentImage')).toHaveText('1');
    await gesture(100, 200, true);
    await expect(page.locator('dialog #currentImage')).toHaveText('1');
    await gesture(100, 200);
    await expect(page.locator('dialog #currentImage')).toHaveText('2');
  });
}

test('mobile menu: hidden links, Escape, Tab, breakpoint cleanup and navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('index.html');
  const nav = page.locator('#site-navigation');
  const burger = page.locator('.burger-btn');
  await expect(nav).toHaveJSProperty('inert', true);
  await burger.click();
  await expect(burger).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.locator('a').first()).toBeFocused();
  const menuAudit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(menuAudit.violations.map(v => v.id)).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(burger).toBeFocused();
  await burger.click();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(nav).toHaveJSProperty('inert', false);
  await expect(page.locator('main')).toHaveJSProperty('inert', false);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await page.setViewportSize({ width: 390, height: 844 });
  await burger.click();
  await nav.getByRole('link', { name: 'ГАЛЕРЕЯ', exact: true }).click();
  await expect(page).toHaveURL(/gallery\.html$/);
});

test('Ctrl+click keeps current page, Back restores visible content, nested 404 works', async ({ page, context }) => {
  await page.goto('index.html');
  const popupPromise = context.waitForEvent('page');
  await page.getByRole('navigation', { name: 'Главное меню' }).getByText('ГАЛЕРЕЯ', { exact: true }).click({ modifiers: ['Control'] });
  const popup = await popupPromise;
  await popup.waitForLoadState();
  await expect(page).toHaveURL(/index\.html$/);
  await popup.close();
  await page.getByRole('navigation', { name: 'Главное меню' }).getByText('ПЕРСОНАЖИ', { exact: true }).click();
  await page.goBack();
  await expect(page.locator('body')).toHaveCSS('opacity', '1');
  const response = await page.goto('missing/nested/page');
  expect(response.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Страница не найдена');
  await page.getByRole('link', { name: 'На главную', exact: true }).click();
  await expect(page).toHaveURL(/\/TLoU-Web\/index\.html$/);
});

test('gallery requests only selected full-size image and neighbours', async ({ page }) => {
  const requested = new Set();
  page.on('request', request => { if (/gallery\/\d+-1600\.(webp|jpg)$/.test(request.url())) requested.add(request.url()); });
  await page.goto('gallery.html');
  await page.waitForLoadState('networkidle');
  expect(requested.size).toBe(0);
  await page.locator('.gallery-open').first().click();
  await page.waitForLoadState('networkidle');
  expect(requested.size).toBeLessThanOrEqual(3);
});

test('failed WebP uses JPEG, then a local placeholder if both fail', async ({ page }) => {
  await page.route('**/optimized/gallery/1-*.webp', route => route.abort());
  let releaseJPEG;
  let requestedJPEG;
  const gate = new Promise(resolve => { releaseJPEG = resolve; });
  const requested = new Promise(resolve => { requestedJPEG = resolve; });
  await page.route('**/optimized/gallery/1-*.jpg', async route => { requestedJPEG(); await gate; await route.continue(); });
  const image = page.locator('.gallery-card img').first();
  try {
    await page.goto('gallery.html', { waitUntil: 'domcontentloaded' });
    await requested;
    // A cached source failure and its queued error can arrive during JPEG loading.
    await image.evaluate(img => img.dispatchEvent(new Event('error')));
    releaseJPEG();
    await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0 && img.currentSrc.endsWith('.jpg'))).toBe(true);
  } finally { releaseJPEG(); }
  await page.route('**/optimized/gallery/1-*.jpg', route => route.abort());
  await page.reload();
  await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth > 0 && img.currentSrc.startsWith('data:image/svg+xml'))).toBe(true);
});

test('reduced motion, landscape dialogs and accessibility scan', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const file of ['index.html', 'characters.html', 'gallery.html', '404.html']) {
    await page.goto(file);
    await page.waitForLoadState('networkidle');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }))).toEqual([]);
  }
  await page.setViewportSize({ width: 844, height: 390 });
  for (const [file, button] of [['characters.html', '.character-open'], ['gallery.html', '.gallery-open']]) {
    await page.goto(file);
    await page.locator(button).first().click();
    await expect(page.locator('dialog [data-close]')).toBeInViewport();
    await expect(page.locator('dialog .modal-content')).toHaveCSS('opacity', '1');
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations.map(v => v.id)).toEqual([]);
    await page.keyboard.press('Escape');
  }
});

test('content and navigation remain readable without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    for (const name of ['index.html', 'characters.html', 'gallery.html']) {
      await page.goto(new URL(name, baseURL).href);
      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('body')).toHaveCSS('opacity', '1');
      await expect(page.getByRole('navigation', { name: 'Главное меню' }).getByText('ГАЛЕРЕЯ', { exact: true })).toBeVisible();
    }
  } finally { await context.close(); }
});
