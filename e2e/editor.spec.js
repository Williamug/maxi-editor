// Core editing in a real browser: typing, formatting, menus, popovers,
// lists, tables, images, layout, themes and lifecycle.
import { test, expect } from '@playwright/test';
import { open, setContent, html, selectText, clickItem, shown, Mod } from './helpers.js';

test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !m.text().includes('ERR_FILE_NOT_FOUND')) errors.push(m.text()); });
  page.errors = errors;
  await open(page);
});

test.afterEach(async ({ page }) => {
  expect(page.errors, 'console errors').toEqual([]);
});

test('loads the sample with a toolbar that fits', async ({ page }) => {
  const layout = await page.evaluate(() => {
    const t = document.querySelector('.maxi-toolbar');
    return { overflow: t.scrollWidth > t.clientWidth, buttons: t.querySelectorAll('.maxi-btn:not([hidden])').length };
  });
  expect(layout.overflow).toBe(false);
  expect(layout.buttons).toBeGreaterThan(8);
  await expect(page.locator('.maxi-content h1')).toHaveText('Welcome to MaxiEditor');
});

test('typing, Enter and inline shortcuts', async ({ page }) => {
  await setContent(page, '<p>Hello</p>');
  await page.keyboard.type(' world');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Second');
  expect(await html(page)).toBe('<p>Hello world</p><p>Second</p>');

  await selectText(page, 'world');
  await page.keyboard.press(`${Mod}+b`);
  await page.keyboard.press(`${Mod}+i`);
  expect(await html(page)).toContain('<strong><em>world</em></strong>');
  await expect(page.locator('.maxi-toolbar [data-command="bold"]')).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press(`${Mod}+z`);
  await page.keyboard.press(`${Mod}+z`);
  expect(await html(page)).toBe('<p>Hello world</p><p>Second</p>');
  await page.keyboard.press(`${Mod}+Shift+z`);
  expect(await html(page)).toContain('<strong>world</strong>');
});

test('text style menu works with mouse and keyboard', async ({ page }) => {
  await setContent(page, '<p>Title</p>');
  await page.click('[data-command="headingSelector"]');
  await page.locator('.maxi-menu-item', { hasText: 'Heading 2' }).click();
  expect(await html(page)).toBe('<h2>Title</h2>');
  await expect(page.locator('[data-command="headingSelector"]')).toContainText('Heading 2');

  await page.focus('[data-command="headingSelector"]');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.maxi-menu-item:focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-command="headingSelector"]')).toBeFocused();
});

test('link editor: validation, add, preview and remove', async ({ page }) => {
  await setContent(page, '<p>Visit our website today</p>');
  await selectText(page, 'website');
  await page.keyboard.press(`${Mod}+k`);
  const input = page.locator('.maxi-link-editor input[name="href"]');
  await expect(input).toBeFocused();
  await input.fill('javascript:alert(1)');
  await page.keyboard.press('Enter');
  await expect(page.locator('.maxi-field-error')).toBeVisible();
  await input.fill('example.com');
  await page.keyboard.press('Enter');
  expect(await html(page)).toBe('<p>Visit our <a href="https://example.com">website</a> today</p>');

  await page.click('.maxi-content a');
  await expect(page.locator('.maxi-link-preview')).toBeVisible();
  await page.click('.maxi-link-preview [data-action="remove"]');
  expect(await html(page)).toBe('<p>Visit our website today</p>');
});

test('colour picker applies text colour and highlight', async ({ page }) => {
  await setContent(page, '<p>Visit our website today</p>');
  await selectText(page, 'Visit');
  await clickItem(page, 'textColor', 'Text colour');
  await page.click('.maxi-colors [data-color="#dc2626"]');
  await selectText(page, 'today');
  await clickItem(page, 'highlight', 'Highlight');
  await page.click('.maxi-colors [data-color="#bbf7d0"]');
  const out = await html(page);
  expect(out).toContain('<span style="color: #dc2626">Visit</span>');
  expect(out).toContain('<mark style="background-color: #bbf7d0">today</mark>');
});

test('lists: toolbar, Tab nesting and no focus trap', async ({ page }) => {
  await setContent(page, '<p>One</p><p>Two</p>');
  await page.keyboard.press(`${Mod}+a`);
  await clickItem(page, 'insertUnorderedList', 'Bulleted list');
  expect(await html(page)).toBe('<ul><li><p>One</p></li><li><p>Two</p></li></ul>');
  await page.click('.maxi-content li:nth-child(2) p');
  await page.keyboard.press('Tab');
  expect(await html(page)).toBe('<ul><li><p>One</p><ul><li><p>Two</p></li></ul></li></ul>');
  await page.keyboard.press('Shift+Tab');
  expect(await html(page)).toBe('<ul><li><p>One</p></li><li><p>Two</p></li></ul>');

  await setContent(page, '<p>Plain</p>');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => editor.hasFocus())).toBe(false);
});

test('tables: grid picker, Tab between cells and actions menu', async ({ page }) => {
  await setContent(page, '<p>Before</p>');
  await clickItem(page, 'insertTable', 'Table');
  await page.hover('.maxi-grid-cell[data-r="3"][data-c="4"]');
  await expect(page.locator('.maxi-grid-label')).toHaveText('3 × 4');
  await page.click('.maxi-grid-cell[data-r="3"][data-c="4"]');
  await expect(page.locator('.maxi-content th')).toHaveCount(4);
  await page.keyboard.type('A');
  await page.keyboard.press('Tab');
  await page.keyboard.type('B');
  await expect(page.locator('.maxi-content th').nth(1)).toHaveText('B');

  await clickItem(page, 'insertTable', 'Table');
  await page.locator('.maxi-menu:not([hidden]) .maxi-menu-item', { hasText: 'Insert row below' }).click();
  await expect(page.locator('.maxi-content tr')).toHaveCount(4);
});

test('images: drop a file, reject unsupported types', async ({ page }) => {
  await setContent(page, '<p>Drop here</p>');
  const result = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 20; canvas.height = 10;
    canvas.getContext('2d').fillRect(0, 0, 20, 10);
    const blob = await new Promise(r => canvas.toBlob(r, 'image/png'));
    const drop = (file) => {
      const dt = new DataTransfer(); dt.items.add(file);
      const p = document.querySelector('.maxi-content p').getBoundingClientRect();
      editor.view.dom.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, clientX: p.left + 5, clientY: p.top + 5, bubbles: true, cancelable: true }));
    };
    drop(new File([blob], 'square.png', { type: 'image/png' }));
    await new Promise(r => setTimeout(r, 300));
    drop(new File([new Uint8Array(4)], 'x.bmp', { type: 'image/bmp' }));
    await new Promise(r => setTimeout(r, 100));
    return { content: editor.getContent(), toast: [...document.querySelectorAll('.maxi-toast')].pop()?.textContent };
  });
  expect(result.content).toContain('alt="square"');
  expect(result.toast).toContain("isn't supported");
});

test('narrow editor moves items into the More menu', async ({ page }) => {
  await page.setViewportSize({ width: 620, height: 900 });
  await page.waitForTimeout(200);
  const more = page.locator('.maxi-toolbar .maxi-more');
  await expect(more).toBeVisible();
  expect(await page.evaluate(() => { const t = document.querySelector('.maxi-toolbar'); return t.scrollWidth <= t.clientWidth; })).toBe(true);
  await more.click();
  const menu = page.locator('.maxi-menu:not([hidden])');
  await expect(menu).toBeVisible();
  const box = await menu.boundingBox();
  expect(box.x + box.width).toBeLessThanOrEqual(620);
});

test('themes, full screen and read-only', async ({ page }) => {
  await page.selectOption('#opt-theme', 'dark');
  await expect(page.locator('.maxi')).toHaveAttribute('data-maxi-theme', 'dark');
  await page.click('[data-command="headingSelector"]');
  await expect(page.locator('.maxi-menu:not([hidden])')).toHaveAttribute('data-maxi-theme', 'dark');
  await page.keyboard.press('Escape');

  await clickItem(page, 'fullscreen', 'Full screen');
  const box = await page.locator('.maxi').boundingBox();
  expect(box.width).toBe(1280);
  await page.click('.maxi-content p');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => editor.isFullscreen)).toBe(false);

  await page.check('#opt-readonly');
  await expect(page.locator('.maxi-content')).toHaveAttribute('contenteditable', 'false');
  await expect(page.locator('.maxi-toolbar [data-command="bold"]')).toBeDisabled();
});

test('destroy and recreate does not leak', async ({ page }) => {
  await page.click('#btn-recreate');
  const before = await page.locator('.maxi-float').count();
  for (let i = 0; i < 3; i++) await page.click('#btn-recreate');
  await expect(page.locator('.maxi-toolbar')).toHaveCount(1);
  await expect(page.locator('.maxi-float')).toHaveCount(before);
});

test('XSS payloads are neutralised', async ({ page }) => {
  await page.click('#btn-xss');
  const results = page.locator('#xss-results li');
  await expect(results.filter({ hasText: '✓' })).toHaveCount(6);
  await expect(page.locator('#xss-results li.fail')).toHaveCount(0);
});

test('placeholder shows when empty', async ({ page }) => {
  await page.click('#btn-clear');
  const content = await page.evaluate(() => getComputedStyle(document.querySelector('.maxi-placeholder'), '::before').content);
  expect(content).toContain('Start writing');
  expect(await shown(page, '.maxi-bubble')).toBe(false);
});
