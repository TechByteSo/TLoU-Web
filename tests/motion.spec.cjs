const { test, expect } = require('@playwright/test');

for (const file of ['characters.html', 'gallery.html']) {
  test(`${file}: cards never fade out during the first paint or delayed initialization`, async ({ page }) => {
    await page.route(/scripts\/(?:characters|gallery)(?:\.min)?\.js$/, async route => {
      await new Promise(resolve => setTimeout(resolve, 300));
      await route.continue();
    });
    await page.addInitScript(() => {
      window.cardSamples = [];
      const start = performance.now();
      function sample() {
        document.querySelectorAll('.character-card, .gallery-card').forEach(card => {
          let opacity = 1;
          for (let element = card; element; element = element.parentElement) opacity *= Number(getComputedStyle(element).opacity);
          window.cardSamples.push(opacity);
        });
        if (performance.now() - start < 1800) requestAnimationFrame(sample);
        else window.cardsSampled = true;
      }
      requestAnimationFrame(sample);
    });
    await page.goto(file);
    await expect.poll(() => page.evaluate(() => window.cardsSampled)).toBe(true);
    const samples = await page.evaluate(() => window.cardSamples);
    expect(samples.length).toBeGreaterThan(20);
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(0.99);
  });
}

test('the SVG back-to-top button returns to the top and remains keyboard accessible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const file of ['index.html', 'gallery.html']) {
    await page.goto(file);
    await page.evaluate(() => window.scrollTo({ top: 1000, behavior: 'instant' }));
    const button = page.getByRole('button', { name: 'Прокрутить страницу вверх' });
    await expect(button).toBeVisible();
    await expect(button.locator('svg')).toHaveAttribute('aria-hidden', 'true');
    await button.focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(button).not.toBeVisible();
  }
});

for (const [file, selector, second, third, total] of [
  ['characters.html', '.character-open', 'characters/Joel2-800', 'characters/Joel3-800', 5],
  ['gallery.html', '.gallery-open', 'gallery/2-1600', 'gallery/3-1600', 15]
]) {
  test(`${file}: keep the decoded image during slow loading, ignore late frames and allow rapid input`, async ({ page }) => {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route(`**/optimized/${second}.webp`, async route => { await gate; await route.continue(); });
    try {
      await page.goto(file);
      const opener = page.locator(selector).first();
      await opener.click();
      const picture = page.locator('dialog .viewer-picture');
      const current = picture.locator('.viewer-frame:not(.viewer-frame--pending):not(.viewer-frame--outgoing) img');
      await expect(picture).not.toHaveAttribute('aria-busy', 'true');
      await expect.poll(() => current.evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true);
      await picture.evaluate(element => {
        window.blankImageFrames = 0;
        window.checkImageFrames = true;
        function sample() {
          const visible = [...element.querySelectorAll('img')].some(image => {
            if (!image.complete || !image.naturalWidth) return false;
            let opacity = 1;
            for (let node = image; node && node !== element; node = node.parentElement) {
              const style = getComputedStyle(node);
              if (style.visibility === 'hidden') return false;
              opacity *= Number(style.opacity);
            }
            return opacity > 0.01;
          });
          if (!visible) window.blankImageFrames++;
          if (window.checkImageFrames) requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      });
      const firstSource = await current.getAttribute('src');
      await page.keyboard.press('ArrowRight');
      await expect(picture).toHaveAttribute('aria-busy', 'true');
      await expect(current).toHaveAttribute('src', firstSource);
      await page.keyboard.press('ArrowRight');
      await expect(picture).not.toHaveAttribute('aria-busy', 'true');
      await expect(current).toHaveAttribute('src', `images/optimized/${third}.jpg`);
      release();
      await page.waitForLoadState('networkidle');
      await expect(current).toHaveAttribute('src', `images/optimized/${third}.jpg`);
      for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
      await expect(page.locator('dialog #currentImage')).toHaveText(String((2 + 8) % total + 1));
      await expect(picture).not.toHaveAttribute('aria-busy', 'true');
      await expect.poll(() => picture.locator('.viewer-frame').count()).toBe(1);
      const blank = await page.evaluate(() => { window.checkImageFrames = false; return window.blankImageFrames; });
      expect(blank).toBe(0);
      await page.keyboard.press('ArrowRight');
      await page.keyboard.press('Escape');
      await expect(page.locator('dialog')).not.toBeVisible();
      await opener.click();
      await expect(page.locator('dialog #currentImage')).toHaveText('1');
      await expect(picture).not.toHaveAttribute('aria-busy', 'true');
      await expect.poll(() => picture.locator('.viewer-frame').count()).toBe(1);
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('dialog #currentImage')).toHaveText('2');
    } finally { release(); }
  });

  test(`${file}: image transitions respect reduced motion`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(file);
    await page.locator(selector).first().click();
    const picture = page.locator('dialog .viewer-picture');
    await expect(picture).not.toHaveAttribute('aria-busy', 'true');
    await page.keyboard.press('ArrowRight');
    await expect(picture).not.toHaveAttribute('aria-busy', 'true');
    expect(await picture.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(picture.locator('.viewer-frame')).toHaveCount(1);
  });
}

test('the favicon is the local TLOU monogram SVG', async ({ page }) => {
  const response = await page.request.get('favicon.svg');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/svg+xml');
  expect(await response.text()).toContain('монограмма TLOU');
});
