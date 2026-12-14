// examples/forms.html: editors created from data-maxi-editor markup by the
// CDN build, with no JavaScript of the page's own.
import { test, expect } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';

const FORMS = pathToFileURL(path.resolve('examples/forms.html')).href;

const content = (page, id) => page.evaluate(id => document.getElementById(id).maxiEditor.getContent(), id);

let errors;
test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(FORMS);
  await page.waitForFunction(() => document.querySelectorAll('.maxi-root.maxi').length === 4);
});
test.afterEach(() => expect(errors).toEqual([]));

test('every data-maxi-editor element becomes an editor with its options', async ({ page }) => {
  // Full preset: tables and images come with their plugins
  await expect(page.locator('#body + .maxi .maxi-toolbar [aria-label^="Table" i], #body + .maxi .maxi-toolbar [aria-label*="table" i]').first()).toBeAttached();
  // The label is the accessible name
  await expect(page.locator('#body + .maxi .maxi-content')).toHaveAttribute('aria-label', 'Body');
  // JSON options
  await expect(page.locator('#notes + .maxi')).toHaveAttribute('data-maxi-theme', 'dark');
  // Minimal preset has no table button
  await expect(page.locator('#summary + .maxi .maxi-toolbar [aria-label*="table" i]')).toHaveCount(0);
});

test('the form submits the HTML, and the saved HTML displays with editor styles', async ({ page }) => {
  await page.locator('#body + .maxi .maxi-content p').first().click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Edited.');
  await page.click('#submit');
  await expect(page.locator('#submitted')).toContainText('plain form</strong>. Edited.');

  const saved = page.locator('#saved');
  await expect(saved.locator('li[data-checked="true"]')).toHaveCount(1);
  // Saved task items get a drawn checkbox and the checked one is struck through
  const box = await saved.locator('li[data-checked="true"]').evaluate(li => {
    const before = getComputedStyle(li, '::before');
    return { content: before.content, width: before.width, decoration: getComputedStyle(li).textDecorationLine };
  });
  expect(box.content).toBe('""');
  expect(parseFloat(box.width)).toBeGreaterThan(10);
  expect(box.decoration).toBe('line-through');
});

test('an empty required editor stops the submit and says why', async ({ page }) => {
  await page.evaluate(() => document.getElementById('body').maxiEditor.setContent(''));
  await page.click('#submit');
  await expect(page.locator('#submitted')).toHaveText('(submit the form)');
  await expect(page.locator('#body + .maxi')).toHaveClass(/is-invalid/);
  await expect(page.locator('#body + .maxi .maxi-content')).toBeFocused();
  await expect(page.locator('.maxi-toast.is-error')).toBeVisible();
});

test('resetting the form restores the editor', async ({ page }) => {
  const initial = await content(page, 'body');
  await page.evaluate(() => document.getElementById('body').maxiEditor.setContent('<p>Changed</p>'));
  await page.click('#reset');
  await expect.poll(() => content(page, 'body')).toBe(initial);
});

test('the textarea fires input, change and blur, and follows textarea.value', async ({ page }) => {
  await page.locator('#synced + .maxi .maxi-content').click();
  await page.keyboard.press('End');
  await page.keyboard.type('!');
  await page.locator('h1').click();
  const log = await page.locator('#log li').allTextContents();
  expect(log.map(l => l.split(':')[0])).toEqual(['blur', 'change', 'input']);

  await page.click('#set-value');
  await expect.poll(() => content(page, 'synced')).toMatch(/^<p>Set from code at <strong>/);
  // Setting the value doesn't echo events back
  await expect(page.locator('#log li')).toHaveCount(3);
});

test('fields added later get an editor; removed ones are destroyed', async ({ page }) => {
  await page.click('#add-field');
  await page.click('#add-field');
  await expect(page.locator('.maxi-root.maxi')).toHaveCount(6);
  expect(await content(page, 'extra-2')).toBe('<p>Field 2</p>');

  const destroyed = page.evaluate(() => new Promise(resolve => document.getElementById('extra-2').maxiEditor.on('destroy', () => resolve(true))));
  await page.click('#remove-field');
  expect(await destroyed).toBe(true);
  await expect(page.locator('.maxi-root.maxi')).toHaveCount(5);
});

test('the page passes axe', async ({ page }) => {
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .include('main')
    // axe fetches stylesheets for some checks, which file:// pages don't allow
    .options({ preload: false })
    .analyze();
  expect(results.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(', ')}`)).toEqual([]);
});

test("theme 'class' follows a dark class on <html>, as Flux and Tailwind set it", async ({ page }) => {
  await page.evaluate(() => document.body.insertAdjacentHTML('afterbegin',
    `<textarea id="themed" data-maxi-editor='{"preset": "full", "theme": "class"}'></textarea>`));
  const editor = page.locator('#themed + .maxi');
  await expect(editor).toHaveAttribute('data-maxi-theme', 'light');

  // The class flips while a menu is open: the menu follows too
  await editor.locator('[data-command="headingSelector"]').click();
  const menu = page.locator('.maxi-menu:not([hidden])');
  await expect(menu).toHaveAttribute('data-maxi-theme', 'light');
  await page.evaluate(() => document.documentElement.classList.add('dark'));
  await expect(editor).toHaveAttribute('data-maxi-theme', 'dark');
  await expect(menu).toHaveAttribute('data-maxi-theme', 'dark');

  // The operating system's setting doesn't matter
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(editor).toHaveAttribute('data-maxi-theme', 'dark');
  await page.evaluate(() => document.documentElement.classList.remove('dark'));
  await expect(editor).toHaveAttribute('data-maxi-theme', 'light');
});
