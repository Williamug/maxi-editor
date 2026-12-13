// Writing features with real keystrokes: Markdown shortcuts, slash
// commands, floating toolbar, task lists, links and image controls.
import { test, expect } from '@playwright/test';
import { open, setContent, html, selectText, shown, Mod } from './helpers.js';

test.beforeEach(async ({ page }) => {
  await open(page, '<p></p>');
});

const markdown = [
  ['# Title', '<h1>Title</h1>'],
  ['> Quote', '<blockquote><p>Quote</p></blockquote>'],
  ['- One', '<ul><li><p>One</p></li></ul>'],
  ['1. One', '<ol><li><p>One</p></li></ol>'],
  ['[ ] Task', '<ul data-type="taskList"><li data-checked="false"><p>Task</p></li></ul>'],
  ['**bold** and *it* and `x` and ~~s~~', '<p><strong>bold</strong> and <em>it</em> and <code>x</code> and <s>s</s></p>'],
  ['a -- b...', '<p>a — b…</p>']
];

for (const [input, expected] of markdown) {
  test(`Markdown: "${input}"`, async ({ page }) => {
    await page.keyboard.type(input);
    expect(await html(page)).toBe(expected);
  });
}

test('Markdown: divider, code block and Backspace undo', async ({ page }) => {
  await page.keyboard.type('---');
  await page.keyboard.type('after');
  expect(await html(page)).toBe('<hr><p>after</p>');

  await setContent(page, '<p></p>');
  await page.keyboard.type('```');
  await page.keyboard.type('const a = 1;');
  expect(await html(page)).toBe('<pre><code>const a = 1;</code></pre>');

  await setContent(page, '<p></p>');
  await page.keyboard.type('# ');
  await page.keyboard.press('Backspace');
  expect(await html(page)).toBe('<p># </p>');
});

test('slash menu: open, filter, choose with keys', async ({ page }) => {
  await setContent(page, '<p>Intro</p><p></p>');
  const hint = await page.evaluate(() => getComputedStyle(document.querySelector('.maxi-slash-hint'), '::before').content);
  expect(hint).toContain('for commands');

  await page.keyboard.type('/');
  const menu = page.locator('.maxi-slash');
  await expect(menu).toBeVisible();
  await page.keyboard.type('tab');
  await expect(menu.locator('.maxi-menu-item.is-active')).toContainText('Table');
  await page.keyboard.press('Enter');
  await expect(page.locator('.maxi-content th')).toHaveCount(3);
  expect(await html(page)).not.toContain('<p>/tab');

  await setContent(page, '<p></p>');
  await page.keyboard.type('/');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Via keys');
  expect(await html(page)).toBe('<h2>Via keys</h2>');
});

test('slash menu: Escape and outside clicks close it', async ({ page }) => {
  await page.keyboard.type('/');
  await page.keyboard.press('Escape');
  await page.keyboard.type('x');
  expect(await shown(page, '.maxi-slash')).toBe(false);
  expect(await html(page)).toBe('<p>/x</p>');

  await page.keyboard.type(' /');
  await expect(page.locator('.maxi-slash')).toBeVisible();
  await page.mouse.click(5, 5);
  expect(await shown(page, '.maxi-slash')).toBe(false);
});

test('floating toolbar: mouse selection, formatting, colour and link', async ({ page }) => {
  await setContent(page, '<p>Select some of these words with the mouse.</p>');
  const box = await page.evaluate(() => {
    const p = document.querySelector('.maxi-content p');
    const r = document.createRange(); r.setStart(p.firstChild, 7); r.setEnd(p.firstChild, 11);
    const b = r.getBoundingClientRect();
    return { x1: b.left + 1, x2: b.right - 1, y: b.top + b.height / 2 };
  });
  await page.mouse.move(box.x1, box.y);
  await page.mouse.down();
  await page.mouse.move(box.x2, box.y, { steps: 5 });
  expect(await shown(page, '.maxi-bubble')).toBe(false); // not while dragging
  await page.mouse.up();
  const bubble = page.locator('.maxi-bubble');
  await expect(bubble).toBeVisible();

  // Never covers the main toolbar
  const [b, t] = await Promise.all([bubble.boundingBox(), page.locator('.maxi-toolbar').boundingBox()]);
  expect(b.y).toBeGreaterThanOrEqual(t.y + t.height);

  await bubble.locator('[data-command="bold"]').click();
  expect(await html(page)).toContain('<strong>some</strong>');
  await expect(bubble.locator('[data-command="bold"]')).toHaveAttribute('aria-pressed', 'true');

  await bubble.locator('[data-command="textColor"]').click();
  await expect(page.locator('.maxi-colors')).toBeVisible();
  await expect(bubble).toBeVisible();
  await page.click('.maxi-colors [data-color="#16a34a"]');
  expect(await html(page)).toContain('color: #16a34a');

  await bubble.locator('[data-command="insertLink"]').click();
  await expect(page.locator('.maxi-link-editor')).toBeVisible();
  await expect(bubble).toBeHidden();
});

test('floating toolbar: keyboard selection and Escape', async ({ page }) => {
  await setContent(page, '<p>Keyboard selection</p>');
  await page.keyboard.press('Shift+ArrowLeft');
  await page.keyboard.press('Shift+ArrowLeft');
  await expect(page.locator('.maxi-bubble')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.maxi-bubble')).toBeHidden();
});

test('task list: checkbox and Enter', async ({ page }) => {
  await setContent(page, '<ul data-type="taskList"><li data-checked="false"><p>Buy milk</p></li></ul>');
  await page.click('.maxi-task input');
  expect(await html(page)).toContain('data-checked="true"');
  await expect(page.locator('.maxi-task-content').first()).toHaveCSS('text-decoration-line', 'line-through');
  await page.click('.maxi-task-content p');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Bake bread');
  expect(await html(page)).toContain('<li data-checked="false"><p>Bake bread</p></li>');
});

test('links: autolink and paste over a selection', async ({ page, context }) => {
  await page.keyboard.type('Visit https://example.com today');
  expect(await html(page)).toBe('<p>Visit <a href="https://example.com">https://example.com</a> today</p>');

  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await setContent(page, '<p>Read the docs here</p>');
  await selectText(page, 'docs');
  await page.evaluate(() => navigator.clipboard.writeText('https://example.com/docs'));
  await page.keyboard.press(`${Mod}+v`);
  expect(await html(page)).toBe('<p>Read the <a href="https://example.com/docs">docs</a> here</p>');
});

test('image: resize handle, alt text and remove', async ({ page }) => {
  await page.click('#btn-sample');
  const image = page.locator('.maxi-content .maxi-image img');
  await image.scrollIntoViewIfNeeded();
  await image.click();
  await expect(page.locator('.maxi-image-bar')).toBeVisible();
  const handle = page.locator('.maxi-image-handle');
  await expect(handle).toBeVisible();

  const h = await handle.boundingBox();
  await page.mouse.move(h.x + 6, h.y + 6);
  await page.mouse.down();
  await page.mouse.move(h.x - 154, h.y + 6, { steps: 8 });
  await page.mouse.up();
  expect(await html(page)).toMatch(/width="(19\d|20\d|210)"/);

  await page.click('.maxi-image-bar [data-action="alt"]');
  await page.keyboard.press(`${Mod}+a`);
  await page.keyboard.type('Blue gradient banner');
  await page.keyboard.press('Enter');
  expect(await html(page)).toContain('alt="Blue gradient banner"');

  await page.click('.maxi-image-bar [data-action="remove"]');
  expect(await html(page)).not.toContain('<img');
});

test('image toolbar follows the image when the editor scrolls', async ({ page }) => {
  await page.click('#btn-sample');
  const image = page.locator('.maxi-content .maxi-image img');
  await image.scrollIntoViewIfNeeded();
  await image.click();
  const bar = page.locator('.maxi-image-bar');
  await expect(bar).toBeVisible();

  const gap = async () => {
    const [b, i] = await Promise.all([bar.boundingBox(), image.boundingBox()]);
    return Math.min(Math.abs(i.y - (b.y + b.height)), Math.abs(b.y - (i.y + i.height)));
  };
  await page.evaluate(() => { document.querySelector('.maxi-scroll').scrollTop -= 60; });
  await page.waitForTimeout(100);
  await expect(bar).toBeVisible();
  expect(await gap()).toBeLessThan(20);

  // Scrolled right out of view: hidden; back again: shown
  await page.evaluate(() => { document.querySelector('.maxi-scroll').scrollTop = 0; });
  await page.waitForTimeout(100);
  await expect(bar).toBeHidden();
  await image.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await page.waitForTimeout(100);
  await expect(bar).toBeVisible();
  expect(await gap()).toBeLessThan(20);
});

test('task items are spaced like other list items', async ({ page }) => {
  await setContent(page, '<ul><li><p>A</p></li><li><p>B</p></li></ul><ul data-type="taskList"><li data-checked="false"><p>A</p></li><li data-checked="false"><p>B</p></li></ul>');
  const gaps = await page.evaluate(() => [...document.querySelectorAll('.maxi-content ul')].map(ul => {
    const [a, b] = ul.querySelectorAll(':scope > li');
    return Math.round(b.getBoundingClientRect().top - a.getBoundingClientRect().bottom);
  }));
  expect(gaps[1]).toBeLessThanOrEqual(gaps[0] + 2);
});
