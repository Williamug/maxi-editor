// @ts-check
import { test, expect } from '@playwright/test';

/** The editor's content for the textarea with this id */
const content = (page, id) => page.evaluate(id => {
  const textarea = document.getElementById(id);
  return textarea && textarea.maxiEditor ? textarea.maxiEditor.getContent() : null;
}, id);

const editable = (page, id) => page.locator(`#${id} + .maxi .maxi-content`);

async function typeAtEnd(page, id, text) {
  await editable(page, id).click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(text);
}

/** Fails the test on any console error or uncaught exception */
function watchErrors(page) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

async function openPost(page) {
  await page.goto('/post');
  await page.waitForFunction(() => window.Livewire && document.getElementById('body')?.maxiEditor);
}

test.describe('Livewire', () => {
  let errors;
  test.beforeEach(({ page }) => { errors = watchErrors(page); });
  test.afterEach(() => expect(errors).toEqual([]));

  test('editors start with the property and wire:model sends typing', async ({ page }) => {
    await openPost(page);
    await expect(page.locator('.maxi-root')).toHaveCount(4);
    expect(await content(page, 'body')).toBe('<p>Hello <strong>Livewire</strong></p>');

    await typeAtEnd(page, 'body', ' and more text');
    await page.click('#save');
    await expect(page.locator('#saved')).toContainText('Hello Livewire and more text');
  });

  test('re-renders keep the editor; server changes reach it', async ({ page }) => {
    await openPost(page);
    await typeAtEnd(page, 'body', ' kept');
    const renders = await page.textContent('#renders');
    await page.click('#rerender');
    await expect(page.locator('#renders')).not.toHaveText(renders);
    expect(await content(page, 'body')).toContain('kept');
    await expect(page.locator('#body + .maxi .maxi-toolbar')).toHaveCount(1);

    await page.click('#set');
    await expect.poll(() => content(page, 'body')).toBe('<p>Set by <em>server</em></p>');

    await page.click('#clear');
    await expect.poll(() => content(page, 'body')).toBe('');
  });

  test('validation errors render and the editor keeps working', async ({ page }) => {
    await openPost(page);
    await page.click('#clear');
    await expect.poll(() => content(page, 'body')).toBe('');
    await page.click('#save');
    await expect(page.locator('#deferred .error')).toHaveCount(1);

    await typeAtEnd(page, 'body', 'Typed after the validation error');
    await page.click('#save');
    await expect(page.locator('#saved')).toContainText('Typed after the validation error');
    await expect(page.locator('#deferred .error')).toHaveCount(0);
  });

  test('wire:model.live updates the server and other editors bound to it', async ({ page }) => {
    await openPost(page);
    await typeAtEnd(page, 'live', ' typing');
    await expect(page.locator('#live-preview')).toContainText('Live typing');
    await expect.poll(() => content(page, 'toggled')).toContain('Live typing');
    expect(await content(page, 'live')).toContain('Live typing');
  });

  test('blur modifier sends only when the editor loses focus', async ({ page }) => {
    await openPost(page);
    await typeAtEnd(page, 'blur', ' changed');
    await page.waitForTimeout(700);
    await expect(page.locator('#blur-preview')).toHaveText('Blur');
    await page.click('#other');
    await expect(page.locator('#blur-preview')).toContainText('Blur changed');
  });

  test('@if removes and recreates the editor', async ({ page }) => {
    await openPost(page);
    await page.click('#toggle');
    await expect(page.locator('#hidden-note')).toBeVisible();
    await expect(page.locator('.maxi-root')).toHaveCount(3);
    await expect(page.locator('#after-toggle')).toBeVisible();

    await page.click('#toggle');
    await expect(page.locator('.maxi-root')).toHaveCount(4);
    await expect.poll(() => content(page, 'toggled')).toBe('<p>Live</p>');
  });

  test('images upload through Livewire and bad files are refused', async ({ page }) => {
    await openPost(page);
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await editable(page, 'body').click();
    const [chooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.locator('#body + .maxi .maxi-toolbar button[aria-label^="Image"], #body + .maxi .maxi-toolbar button[aria-label*="image" i]').first().click()
    ]);
    await chooser.setFiles({ name: 'dot.png', mimeType: 'image/png', buffer: png });
    await page.locator('.maxi-modal button:has-text("Insert")').click();
    const image = page.locator('#body + .maxi .maxi-content img:not(.ProseMirror-separator)');
    await expect(image).toHaveAttribute('src', /^\/storage\/maxi-editor\/[A-Za-z0-9]+\.png$/);
    // The stored file is served back
    await expect.poll(() => image.evaluate(img => img.complete && img.naturalWidth)).toBe(1);

    const refused = await page.evaluate(async () => {
      const editor = document.getElementById('body').maxiEditor;
      try {
        await editor.config.uploadImage(new File(['not an image'], 'x.png', { type: 'image/png' }));
        return 'accepted';
      } catch (error) {
        return error.userMessage || error.message;
      }
    });
    expect(refused).toMatch(/image/i);
    expect(refused).not.toBe('accepted');
  });

  test('wire:navigate there and back gives one working editor per field', async ({ page }) => {
    await openPost(page);
    await page.click('nav a[href="/raw"]');
    await page.waitForURL('**/raw');
    await expect(page.locator('h1')).toHaveText('Raw textarea');
    await expect(page.locator('.maxi-root')).toHaveCount(1);

    const raw = page.locator('[data-maxi-editor] + .maxi .maxi-content');
    await raw.click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(' text');
    await expect(page.locator('#raw-preview')).toContainText('Raw text');
    await page.click('#set');
    await expect.poll(() => page.evaluate(() => document.querySelector('[data-maxi-editor]').maxiEditor.getContent())).toBe('<p>From server</p>');

    await page.goBack();
    await expect(page.locator('h1')).toHaveText('Edit post');
    await expect(page.locator('.maxi-root')).toHaveCount(4);
    await expect(page.locator('.maxi-toolbar')).toHaveCount(4);
    await typeAtEnd(page, 'body', ' after back');
    await page.click('#save');
    await expect(page.locator('#saved')).toContainText('after back');
  });
});

test.describe('Blade form', () => {
  test('uses the label, keeps old input after a validation error and submits HTML', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/form');
    await page.waitForFunction(() => document.getElementById('body')?.maxiEditor);
    await expect(editable(page, 'body')).toHaveAttribute('aria-label', 'Body');

    await typeAtEnd(page, 'body', ' x');
    await Promise.all([page.waitForNavigation(), page.click('#submit')]);
    await page.waitForFunction(() => document.getElementById('body')?.maxiEditor);
    await expect(page.locator('.error')).toHaveCount(1);
    expect(await content(page, 'body')).toBe('<p>Initial x</p>');

    await typeAtEnd(page, 'body', ' with enough text now');
    await Promise.all([page.waitForNavigation(), page.click('#submit')]);
    await expect(page.locator('#saved')).toContainText('with enough text now');
    expect(errors).toEqual([]);
  });

  test('a required, empty editor shows the message and takes the focus', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/form');
    await page.waitForFunction(() => document.getElementById('body')?.maxiEditor);
    await page.evaluate(() => document.getElementById('body').maxiEditor.setContent(''));
    await page.click('#submit');
    await expect(page.locator('#body + .maxi')).toHaveClass(/is-invalid/);
    await expect(editable(page, 'body')).toBeFocused();
    await expect(editable(page, 'body')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('.maxi-toast.is-error')).toBeVisible();
    expect(page.url()).toMatch(/\/form$/);

    await page.keyboard.type('Now it has text');
    await expect(page.locator('#body + .maxi')).not.toHaveClass(/is-invalid/);
    expect(errors).toEqual([]);
  });
});

test('Alpine x-model works both ways', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/alpine');
  await page.waitForFunction(() => window.Alpine && document.querySelector('textarea').maxiEditor);
  const editor = () => page.evaluate(() => document.querySelector('textarea').maxiEditor.getContent());
  expect(await editor()).toBe('<p>Alpine <em>start</em></p>');

  await page.locator('.maxi-content').click();
  await page.keyboard.press('ControlOrMeta+End');
  await page.keyboard.type(' typed');
  await expect(page.locator('#alpine-preview')).toContainText('Alpine start typed');

  await page.click('#reset');
  await expect.poll(editor).toBe('<p>Reset by Alpine</p>');
  expect(errors).toEqual([]);
});
