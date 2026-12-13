import { pathToFileURL } from 'node:url';
import path from 'node:path';

export const PLAYGROUND = pathToFileURL(path.resolve('examples/index.html')).href;
export const Mod = process.platform === 'darwin' ? 'Meta' : 'Control';

/** Opens the playground and replaces the content */
export async function open(page, content) {
  await page.goto(PLAYGROUND);
  await page.waitForFunction(() => typeof editor !== 'undefined' && editor && editor.view);
  if (content !== undefined) await setContent(page, content);
}

/** Replaces the content, focuses the editor and puts the cursor at the end */
export async function setContent(page, content) {
  await page.evaluate((c) => {
    editor.setContent(c);
    editor.focus();
    const sel = getSelection();
    const last = editor.element.lastElementChild || editor.element;
    sel.selectAllChildren(last);
    sel.collapseToEnd();
  }, content);
  await page.waitForTimeout(30);
}

/** Editor HTML with browser colour normalisation undone (rgb() -> hex) */
export function html(page) {
  return page.evaluate(() => editor.getContent()
    .replace(/rgb\((\d+), (\d+), (\d+)\)/g, (m, r, g, b) => '#' + [r, g, b].map(n => Number(n).toString(16).padStart(2, '0')).join(''))
    .replace(/;"/g, '"'));
}

/** Selects the first occurrence of `text` with a real DOM selection */
export async function selectText(page, text) {
  await page.evaluate((t) => {
    const walker = document.createTreeWalker(editor.element, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const i = node.data.indexOf(t);
      if (i >= 0) {
        editor.focus();
        const range = document.createRange();
        range.setStart(node, i);
        range.setEnd(node, i + t.length);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        return;
      }
    }
    throw new Error(`"${t}" not found`);
  }, text);
  await page.waitForTimeout(50);
}

/** Clicks a toolbar item, through the "More" menu when it has overflowed */
export async function clickItem(page, command, label) {
  const button = page.locator(`.maxi-toolbar [data-command="${command}"]`);
  if (await button.isVisible()) return button.click();
  await page.click('.maxi-toolbar .maxi-more');
  await page.locator('.maxi-menu:not([hidden]) .maxi-menu-item', { hasText: label }).first().click();
}

/** Whether any element matching `selector` is shown */
export function shown(page, selector) {
  return page.evaluate((s) => [...document.querySelectorAll(s)].some(e => !e.hidden), selector);
}
