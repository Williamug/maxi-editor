// The same checks for each framework, in a production Vite build that imports
// maxi-editor/react, maxi-editor/vue and maxi-editor/svelte by package name.
import { test, expect } from '@playwright/test';

const content = page => page.locator('main .maxi-root').first().locator('.maxi-content');

for (const framework of ['react', 'vue', 'svelte']) {
  test.describe(framework, () => {
    let errors;
    test.beforeEach(async ({ page }) => {
      errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(`/${framework}.html`);
      await expect(content(page)).toBeVisible();
    });
    test.afterEach(() => expect(errors).toEqual([]));

    test('one editor, with the full toolbar and its plugins', async ({ page }) => {
      const editors = framework === 'svelte' ? 2 : 1;
      await expect(page.locator('.maxi-root.maxi')).toHaveCount(editors);
      const toolbar = page.locator('main .maxi-root').first().locator('.maxi-toolbar');
      await expect(toolbar.locator('button[aria-label*="table" i]').first()).toBeAttached();
      await expect(content(page)).toHaveAttribute('aria-label', 'Body');
      await expect(content(page)).toHaveText(`Hello from ${framework[0].toUpperCase() + framework.slice(1)}`);
    });

    test('typing updates the bound value and the hidden input', async ({ page }) => {
      await content(page).locator('p').click();
      await page.keyboard.press('End');
      await page.keyboard.type(' and more');
      await expect(page.locator('#value')).toHaveText(/and more<\/p>$/);
      // Typing fast isn't interrupted by the value coming back
      await page.keyboard.type(' abcdefghij', { delay: 5 });
      await expect(page.locator('#value')).toHaveText(/and more abcdefghij<\/p>$/);
      await expect(content(page)).toContainText('and more abcdefghij');
      expect(await page.inputValue('input[type=hidden][name=body]')).toMatch(/and more abcdefghij<\/p>$/);
    });

    test('setting the value from outside updates the editor', async ({ page }) => {
      await page.click('#set');
      await expect(content(page).locator('strong')).toHaveText('outside');
      expect(await page.inputValue('input[type=hidden][name=body]')).toBe('<p>Set from <strong>outside</strong></p>');
      // Typing afterwards continues from the new content
      await content(page).locator('p').click();
      await page.keyboard.press('End');
      await page.keyboard.type('!');
      await expect(page.locator('#value')).toHaveText('<p>Set from <strong>outside!</strong></p>');
    });

    test('live props, the editor instance, and unmounting', async ({ page }) => {
      await page.click('#dark');
      await expect(page.locator('main .maxi-root').first()).toHaveAttribute('data-maxi-theme', 'dark');
      await page.click('#focus');
      await expect(content(page)).toBeFocused();

      const before = await page.locator('.maxi-root.maxi').count();
      await page.click('#toggle');
      await expect(page.locator('.maxi-root.maxi')).toHaveCount(before - 1);
      await expect(page.locator('.maxi-popover, .maxi-bubble').filter({ visible: true })).toHaveCount(0);
      await page.click('#toggle');
      await expect(page.locator('.maxi-root.maxi')).toHaveCount(before);
      // Remounted with the current value
      await expect(content(page)).toHaveText(`Hello from ${framework[0].toUpperCase() + framework.slice(1)}`);
    });
  });
}

test('svelte action: two-way value', async ({ page }) => {
  await page.goto('/svelte.html');
  const notes = page.locator('#action .maxi-content');
  await expect(notes).toHaveText('Notes');
  await notes.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' updated');
  await expect(page.locator('#notes')).toHaveText('<p>Notes updated</p>');
});
