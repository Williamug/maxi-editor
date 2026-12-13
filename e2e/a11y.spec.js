// Accessibility: automated WCAG 2.1 AA checks (axe) on the editor and all of
// its floating UI, plus keyboard-only operation.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import path from 'node:path';
import { open, setContent, selectText, Mod } from './helpers.js';

/** Runs axe on the editor and its popovers only (not the playground page) */
async function audit(page, { disable = [] } = {}) {
  // Popovers fade in; measuring contrast mid-animation gives false failures
  await page.waitForFunction(() => document.getAnimations().every(a => a.playState !== 'running'));
  const results = await new AxeBuilder({ page })
    .disableRules(disable)
    .include('.maxi')
    .include('.maxi-float:not([hidden])')
    .include('.maxi-modal')
    // Text and highlight colours chosen by the author are the author's responsibility
    .exclude('.maxi-content [style*="color"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map(v => `${v.id} (${v.impact}): ${v.help} — ${v.nodes.map(n => n.target.join(' ')).slice(0, 3).join(' | ')}`);
}

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await open(page);
      await page.selectOption('#opt-theme', theme);
    });

    test('editor with sample content', async ({ page }) => {
      expect(await audit(page)).toEqual([]);
    });

    test('text style menu', async ({ page }) => {
      await page.click('[data-command="headingSelector"]');
      expect(await audit(page)).toEqual([]);
    });

    test('colour picker and floating toolbar', async ({ page }) => {
      await selectText(page, 'playground');
      await page.locator('.maxi-bubble [data-command="textColor"]').click();
      await expect(page.locator('.maxi-colors')).toBeVisible();
      expect(await audit(page)).toEqual([]);
    });

    test('link editor and link preview', async ({ page }) => {
      await selectText(page, 'playground');
      await page.keyboard.press(`${Mod}+k`);
      expect(await audit(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await page.click('.maxi-content a');
      await expect(page.locator('.maxi-link-preview')).toBeVisible();
      expect(await audit(page)).toEqual([]);
    });

    test('slash menu', async ({ page }) => {
      await setContent(page, '<p>Intro</p><p></p>');
      await page.keyboard.type('/');
      await expect(page.locator('.ProseMirror')).toHaveAttribute('aria-activedescendant', /maxi-menu-\d+-0/);
      // The slash menu never takes focus: it is driven with arrow keys from the editor
      // (aria-activedescendant) and scrolls the highlighted entry into view, so a tab
      // stop on its scroll container would only get in the way.
      expect(await audit(page, { disable: ['scrollable-region-focusable'] })).toEqual([]);
      await page.keyboard.press('Escape');
      await expect(page.locator('.ProseMirror')).not.toHaveAttribute('aria-activedescendant', /./);
    });

    test('table grid, table menu and image toolbar', async ({ page }) => {
      await setContent(page, '<p>x</p>');
      await page.evaluate(() => editor.executeCommand('insertTable'));
      expect(await audit(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await page.evaluate(() => editor.executeCommand('insertTable', { rows: 2, cols: 2 }));
      await page.evaluate(() => editor.executeCommand('insertTable'));
      expect(await audit(page)).toEqual([]);
      await page.keyboard.press('Escape');
      await page.click('#btn-sample');
      await page.locator('.maxi-content .maxi-image img').click();
      await expect(page.locator('.maxi-image-bar')).toBeVisible();
      expect(await audit(page)).toEqual([]);
    });
  });
}

test('image dialog is a labelled modal that traps and returns focus', async ({ page }, testInfo) => {
  await open(page, '<p>x</p>');
  const png = testInfo.outputPath('dot.png');
  await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 4;
    window.__png = c.toDataURL('image/png');
  });
  const data = await page.evaluate(() => window.__png.split(',')[1]);
  await (await import('node:fs/promises')).writeFile(png, Buffer.from(data, 'base64'));

  const chooser = page.waitForEvent('filechooser');
  await page.evaluate(() => editor.executeCommand('insertImage'));
  await (await chooser).setFiles(path.resolve(png));

  const dialog = page.locator('.maxi-modal [role="dialog"]');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  await expect(dialog).toHaveAccessibleName('Insert image');
  await expect(page.locator('#maxi-image-alt')).toBeFocused();
  expect(await audit(page)).toEqual([]);

  // Tab cycles inside the dialog
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => !!document.activeElement.closest('.maxi-modal'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('keyboard only: one tab stop for the toolbar, arrows inside, then the content', async ({ page }) => {
  await open(page);
  await page.focus('#btn-sample'); // something before the editor in tab order is not guaranteed; start in the toolbar
  await page.locator('.maxi-toolbar .maxi-btn[tabindex="0"]').focus();
  const first = await page.evaluate(() => document.activeElement.dataset.command);
  await page.keyboard.press('ArrowRight');
  const second = await page.evaluate(() => document.activeElement.dataset.command);
  expect(second).not.toBe(first);
  await expect(page.locator('.maxi-toolbar .maxi-btn[tabindex="0"]')).toHaveCount(1);

  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => editor.hasFocus())).toBe(true);
  await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => document.activeElement.dataset.command)).toBe(second);
});

test('formatting shortcuts are announced to screen readers', async ({ page }) => {
  await open(page, '<p>Hello world</p>');
  await selectText(page, 'world');
  const region = page.locator('.maxi .maxi-sr-only[aria-live="polite"]');
  await page.keyboard.press(`${Mod}+b`);
  await expect(region).toHaveText('Bold on');
  await page.keyboard.press(`${Mod}+b`);
  await expect(region).toHaveText('Bold off');
});

test('reduced motion turns animations off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.click('[data-command="headingSelector"]');
  const animation = await page.evaluate(() => getComputedStyle(document.querySelector('.maxi-menu:not([hidden])')).animationName);
  expect(animation).toBe('none');
});

test('forced colours (Windows High Contrast) keep pressed buttons visible', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page, '<p>Hello world</p>');
  await selectText(page, 'world');
  await page.keyboard.press(`${Mod}+b`);
  const bold = page.locator('.maxi-toolbar [data-command="bold"]');
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(bold).toHaveCSS('outline-style', 'solid');
});
