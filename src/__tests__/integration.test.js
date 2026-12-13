/**
 * Plugin integration tests
 */

import { TextSelection } from 'prosemirror-state';
import { MaxiEditor } from '../core/MaxiEditor.js';
import {
  HighlightPlugin, InsertLinkPlugin, StrikeThroughPlugin, RemoveLinkPlugin,
  TablePlugin, TextColorPlugin, BackgroundColorPlugin, ImageUploadPlugin
} from '../plugins/index.js';
import { normalizeURL } from '../plugins/InsertLinkPlugin.js';
import { html } from '../test-fixtures.js';

const ALL_PLUGINS = [
  HighlightPlugin, InsertLinkPlugin, StrikeThroughPlugin, RemoveLinkPlugin,
  TablePlugin, TextColorPlugin, BackgroundColorPlugin, ImageUploadPlugin
];

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function select(editor, text) {
  let found = null;
  editor.state.doc.descendants((node, pos) => {
    if (found || !node.isText) return !found;
    const i = node.text.indexOf(text);
    if (i >= 0) found = { from: pos + i, to: pos + i + text.length };
    return false;
  });
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, found.from, found.to)));
}

describe('plugins', () => {
  let container;
  let editor;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    editor = new MaxiEditor(container, {
      content: '<p>Hello world</p>',
      plugins: ALL_PLUGINS,
      toolbar: ['bold', 'textColor', 'highlight', 'backgroundColor', 'insertLink', 'removeLink', 'table', 'image', 'strikeThrough']
    });
  });

  afterEach(() => {
    if (editor) editor.destroy();
    document.body.innerHTML = '';
  });

  it('initialises every plugin and registers its toolbar item', () => {
    ['textColor', 'highlight', 'backgroundColor', 'insertLink', 'removeLink', 'insertTable', 'insertImage', 'table', 'image']
      .forEach(name => expect(editor.commandRegistry.has(name)).toBe(true));
    ['textColor', 'highlight', 'backgroundColor', 'insertLink', 'removeLink', 'table', 'image']
      .forEach(name => expect(editor.toolbar.getButton(name)).not.toBeNull());
    // strikeThrough is built in now; the v2 name still works as a command
    expect(editor.toolbar.getButton('strikeThrough')).not.toBeNull();
  });

  it('applies colours directly and through the picker', () => {
    select(editor, 'Hello');
    editor.executeCommand('textColor', '#2563eb');
    expect(html(editor)).toContain('<span style="color: #2563eb">Hello</span>');

    select(editor, 'world');
    editor.toolbar.getButton('highlight').click();
    const picker = document.querySelector('.maxi-colors');
    expect(picker.hidden).toBe(false);
    expect(picker.querySelectorAll('[role="tab"]').length).toBe(2);
    picker.querySelector('[data-color="#fef08a"]').click();
    expect(html(editor)).toContain('<mark style="background-color: #fef08a">world</mark>');
    expect(picker.hidden).toBe(true);
  });

  it('removes a colour with the "none" swatch', () => {
    select(editor, 'Hello');
    editor.executeCommand('textColor', '#2563eb');
    select(editor, 'Hello');
    editor.toolbar.getButton('textColor').click();
    document.querySelector('.maxi-colors .maxi-swatch.is-none').click();
    expect(html(editor)).toBe('<p>Hello world</p>');
  });

  it('adds a link through the popover and validates the URL', () => {
    select(editor, 'world');
    editor.toolbar.getButton('insertLink').click();
    const form = document.querySelector('.maxi-link-editor form');
    expect(form).not.toBeNull();

    form.querySelector('[name=href]').value = 'javascript:alert(1)';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(document.querySelector('.maxi-field-error').hidden).toBe(false);
    expect(html(editor)).not.toContain('<a');

    form.querySelector('[name=href]').value = 'example.com/page';
    form.querySelector('[name=target]').checked = true;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(html(editor)).toBe('<p>Hello <a href="https://example.com/page" target="_blank" rel="noopener noreferrer">world</a></p>');
  });

  it('inserts a link with text when nothing is selected', () => {
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, editor.state.doc.content.size - 1)));
    editor.executeCommand('insertLink');
    const form = document.querySelector('.maxi-link-editor form');
    form.querySelector('[name=href]').value = 'hi@example.com';
    form.querySelector('[name=text]').value = 'Email me';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(html(editor)).toBe('<p>Hello world<a href="mailto:hi@example.com">Email me</a></p>');
  });

  it('normalizes URLs', () => {
    expect(normalizeURL('example.com')).toBe('https://example.com');
    expect(normalizeURL('www.example.com/a?b=1')).toBe('https://www.example.com/a?b=1');
    expect(normalizeURL('me@site.io')).toBe('mailto:me@site.io');
    expect(normalizeURL('https://x.y')).toBe('https://x.y');
    expect(normalizeURL('/relative')).toBe('/relative');
    expect(normalizeURL('  ')).toBe('');
  });

  it('removes a link', () => {
    select(editor, 'world');
    editor.executeCommand('insertLink', 'https://example.com');
    expect(editor.toolbar.getButton('removeLink').disabled).toBe(false);
    editor.executeCommand('removeLink');
    expect(html(editor)).toBe('<p>Hello world</p>');
  });

  it('inserts a table with a header row and edits it', () => {
    select(editor, 'world');
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, editor.state.doc.content.size - 1)));
    editor.executeCommand('insertTable', { rows: 3, cols: 2 });
    const out = html(editor);
    expect((out.match(/<th/g) || []).length).toBe(2);
    expect((out.match(/<td/g) || []).length).toBe(4);
    // Cursor lands in the first header cell
    expect(editor.state.selection.$from.node(-1).type.name).toBe('table_header');

    editor.executeCommand('addRowAfter');
    expect((editor.getContent().match(/<tr/g) || []).length).toBe(4);
    editor.executeCommand('addColumnAfter');
    expect((editor.getContent().match(/<th/g) || []).length).toBe(3);
    editor.executeCommand('deleteTable');
    expect(html(editor)).not.toContain('<table');
  });

  it('rejects invalid table sizes', () => {
    expect(editor.executeCommand('insertTable', { rows: 0, cols: 3 })).toBe(false);
    expect(editor.executeCommand('insertTable', { rows: 3, cols: 500 })).toBe(false);
  });

  it('uses the grid picker outside a table and the actions menu inside one', () => {
    editor.toolbar.getButton('table').click();
    const grid = document.querySelector('.maxi-grid-picker');
    expect(grid.hidden).toBe(false);
    grid.querySelector('[data-r="2"][data-c="3"]').click();
    expect((editor.getContent().match(/<tr/g) || []).length).toBe(2);

    editor.toolbar.getButton('table').click();
    const labels = [...document.querySelectorAll('.maxi-menu:not([hidden]) .maxi-menu-item')].map(b => b.textContent.trim());
    expect(labels).toContain('Insert row below');
    expect(labels).toContain('Delete table');
  });

  it('inserts an image from a URL and refuses unsafe sources', () => {
    expect(editor.executeCommand('insertImage', { src: PIXEL, alt: 'Dot', width: 40 })).toBe(true);
    expect(html(editor)).toContain('alt="Dot"');
    expect(html(editor)).toContain('width="40"');
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(editor.executeCommand('insertImage', { src: 'javascript:alert(1)' })).toBe(false);
    expect(editor.executeCommand('insertImage', { src: 'data:image/svg+xml,<svg onload=alert(1)>' })).toBe(false);
    spy.mockRestore();
  });

  it('keeps tables and images when content is loaded', () => {
    editor.setContent(`<table><tr><th>A</th></tr><tr><td style="background-color: #fef08a">B</td></tr></table><p><img src="${PIXEL}" alt="x"></p>`);
    const out = html(editor);
    expect(out).toContain('<th');
    expect(out).toContain('background-color: #fef08a');
    expect(out).toContain('<img');
  });

  it('cleans up popovers on destroy', () => {
    editor.toolbar.getButton('textColor').click();
    editor.toolbar.getButton('insertLink').click();
    expect(document.querySelectorAll('.maxi-float').length).toBeGreaterThan(0);
    editor.destroy();
    editor = null;
    expect(document.querySelectorAll('.maxi-float').length).toBe(0);
  });
});
