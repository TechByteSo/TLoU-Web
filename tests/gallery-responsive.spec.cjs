const { test, expect } = require('@playwright/test');

async function expectOutsidePhoto(control, picture) {
  const [button, image] = await Promise.all([control.boundingBox(), picture.boundingBox()]);
  expect(button).not.toBeNull();
  expect(image).not.toBeNull();
  const overlaps = button.x < image.x + image.width && button.x + button.width > image.x
    && button.y < image.y + image.height && button.y + button.height > image.y;
  expect(overlaps, 'Frame controls must not cover the character photograph').toBe(false);
}

test('gallery: phones and tablets use the available screen without controls covering the image', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('gallery.html');
  const opener = page.locator('.gallery-open').first();
  await opener.click();
  const dialog = page.locator('dialog');
  const close = dialog.locator('[data-close]');
  const picker = dialog.getByRole('combobox', { name: 'Выбрать скриншот' });
  const picture = dialog.locator('.viewer-picture');
  const image = picture.locator('.viewer-frame:not(.viewer-frame--pending):not(.viewer-frame--outgoing) img');
  await expect(picture).not.toHaveAttribute('aria-busy', 'true');
  await expect(picker.locator('option:checked')).toHaveText('1');
  await expect(dialog.locator('.image-counter')).toHaveText('1');

  for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [1024, 768], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect(dialog.locator('.prev-btn')).toBeHidden();
    await expect(dialog.locator('.next-btn')).toBeHidden();
    await expect(picker).toBeInViewport();
    await expect(close).toBeInViewport();
    const layout = await image.evaluate(img => {
      const box = img.getBoundingClientRect();
      const scale = Math.min(box.width / img.naturalWidth, box.height / img.naturalHeight);
      const paintedWidth = img.naturalWidth * scale;
      const paintedHeight = img.naturalHeight * scale;
      const content = img.closest('.modal-content');
      return {
        paintedWidth, paintedHeight,
        top: box.top + (box.height - paintedHeight) / 2,
        bottom: box.bottom - (box.height - paintedHeight) / 2,
        closeBottom: content.querySelector('[data-close]').getBoundingClientRect().bottom,
        pickerBottom: content.querySelector('select').getBoundingClientRect().bottom,
        scrolls: content.scrollHeight > content.clientHeight || content.scrollWidth > content.clientWidth
      };
    });
    // Fit the photograph to the screen, keeping a narrow gutter and a control bar.
    const availableScale = Math.min((width - 16) / 1600, (height - 64) / 900);
    expect(layout.paintedWidth).toBeGreaterThanOrEqual(1600 * availableScale - 1);
    expect(layout.paintedHeight).toBeGreaterThanOrEqual(900 * availableScale - 1);
    expect(layout.top).toBeGreaterThanOrEqual(Math.max(layout.closeBottom, layout.pickerBottom));
    expect(layout.bottom).toBeLessThanOrEqual(height);
    expect(layout.scrolls).toBe(false);
  }

  // Hidden arrows must not break the dialog's focus loop.
  await close.focus();
  await page.keyboard.press('Shift+Tab');
  await expect(picker).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await picker.selectOption({ value: '7' });
  await expect(picker.locator('option:checked')).toHaveText('8');
  await expect(image).toHaveAttribute('src', 'images/optimized/gallery/8-1600.jpg');
  await expect(picture).not.toHaveAttribute('aria-busy', 'true');
  await close.focus();
  await page.keyboard.press('ArrowRight');
  await expect(picker).toHaveValue('8');
  await expect(image).toHaveAttribute('src', 'images/optimized/gallery/9-1600.jpg');

  // Changing the breakpoint preserves the selected image and desktop controls.
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(picker).toBeHidden();
  await expect(dialog.locator('.prev-btn')).toBeVisible();
  await expect(dialog.locator('.next-btn')).toBeVisible();
  await expect(dialog.locator('#currentImage')).toHaveText('9');
  await dialog.locator('.prev-btn').click();
  await expect(dialog.locator('#currentImage')).toHaveText('8');
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('viewers: a large touch tablet hides navigation arrows on both pages', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ viewport: { width: 1366, height: 1024 }, hasTouch: true, reducedMotion: 'reduce' });
  try {
    const page = await context.newPage();
    for (const [file, selector] of [['gallery.html', '.gallery-open'], ['characters.html', '.character-open']]) {
      await page.goto(new URL(file, baseURL).href);
      await page.locator(selector).first().click();
      const dialog = page.locator('dialog');
      await expect(dialog.locator('.prev-btn')).toBeHidden();
      await expect(dialog.locator('.next-btn')).toBeHidden();
      if (file === 'gallery.html') {
        await expect(dialog.getByRole('combobox', { name: 'Выбрать скриншот' })).toBeVisible();
        const box = await dialog.locator('.modal-content').boundingBox();
        expect(box.width).toBe(1366);
        expect(box.height).toBe(1024);
      } else {
        const picker = dialog.getByRole('combobox', { name: 'Выбрать изображение персонажа' });
        await expect(picker).toBeVisible();
        await expect(dialog.locator('.viewer-picture')).not.toHaveAttribute('aria-busy', 'true');
        await expectOutsidePhoto(picker, dialog.locator('.viewer-picture'));
      }
      await page.keyboard.press('Tab');
      expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
      await dialog.locator('[data-close]').click();
      await expect(dialog).toBeHidden();
    }
  } finally { await context.close(); }
});

test('characters: screenshots fill their frame without cropping or letterbox bands', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('characters.html');
    const dialog = page.locator('dialog');
    for (const opener of await page.locator('.character-open').all()) {
      await opener.click();
      const total = await dialog.locator('.character-picker option').count();
      for (let index = 0; index < total; index++) {
        await expect(dialog.locator('#currentImage')).toHaveText(String(index + 1));
        await expect(dialog.locator('.viewer-picture')).not.toHaveAttribute('aria-busy', 'true');
        const dimensions = await dialog.locator('.viewer-frame img').evaluate(image => {
          const frame = image.closest('.viewer-picture').getBoundingClientRect();
          const bounds = image.getBoundingClientRect();
          return { width: bounds.width, height: bounds.height, ratio: image.naturalWidth / image.naturalHeight, frameWidth: frame.width, frameHeight: frame.height };
        });
        expect(Math.abs(dimensions.height - dimensions.width / dimensions.ratio)).toBeLessThan(1);
        expect(Math.abs(dimensions.frameWidth - dimensions.width)).toBeLessThan(1);
        expect(Math.abs(dimensions.frameHeight - dimensions.height)).toBeLessThan(1);
        if (index + 1 < total) await page.keyboard.press('ArrowRight');
      }
      await dialog.locator('[data-close]').click();
    }
  }
});

test('characters: tap selection follows each character, keyboard input and reopening', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('characters.html');
  const dialog = page.locator('dialog');
  const picker = dialog.getByRole('combobox', { name: 'Выбрать изображение персонажа' });
  const close = dialog.locator('[data-close]');
  for (const [name, total] of [['Джоэл', 5], ['Элли', 4], ['Томми', 2]]) {
    const opener = page.locator(`.character-open[data-character="${name}"]`);
    await opener.click();
    await expect(dialog.locator('.viewer-picture')).not.toHaveAttribute('aria-busy', 'true');
    await expectOutsidePhoto(picker, dialog.locator('.viewer-picture'));
    await expect(picker.locator('option')).toHaveCount(total);
    await expect(picker).toHaveValue('0');
    await close.focus();
    await page.keyboard.press('Shift+Tab');
    await expect(dialog.locator('.modal-body')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(picker).toBeFocused();
    await picker.selectOption({ value: String(total - 1) });
    await expect(dialog.locator('#currentImage')).toHaveText(String(total));
    await expect(dialog.locator('.viewer-frame:not(.viewer-frame--pending):not(.viewer-frame--outgoing) img')).toHaveAttribute('alt', `${name} — изображение ${total}`);
    await close.focus();
    await page.keyboard.press('ArrowRight');
    await expect(picker).toHaveValue('0');
    await page.keyboard.press('Escape');
    await expect(opener).toBeFocused();
  }
  await page.locator('.character-open').first().click();
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(picker).toBeHidden();
  await expect(dialog.locator('.next-btn')).toBeVisible();
  await expect(dialog.locator('.viewer-picture')).not.toHaveAttribute('aria-busy', 'true');
  await expectOutsidePhoto(dialog.locator('.image-counter'), dialog.locator('.viewer-picture'));
});
