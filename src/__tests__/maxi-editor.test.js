/**
 * MaxiEditor core tests (ProseMirror engine)
 */

import { TextSelection } from 'prosemirror-state';
import { MaxiEditor } from '../core/MaxiEditor.js';
import { normalizeShortcut } from '../core/KeyboardHandler.js';
import { sampleHTML, html } from '../test-fixtures.js';

/** Selects the text between two strings' positions in the document */
function selectText(editor, text) {
  const doc = editor.state.doc;
  let found = null;
  doc.descendants((node, pos) => {
    if (found || !node.isText) return !found;
    const index = node.text.indexOf(text);
    if (index >= 0) found = { from: pos + index, to: pos + index + text.length };
    return false;
  });
  if (!found) throw new Error(`"${text}" not found`);
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(doc, found.from, found.to)));
  return found;
}

function cursorIn(editor, text) {
  const { from } = selectText(editor, text);
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, from + 1)));
}

describe('MaxiEditor', () => {
  let container;
  let editor;

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (editor) editor.destroy();
    editor = null;
    document.body.innerHTML = '';
  });

  describe('initialisation', () => {
    it('builds the shell, toolbar and editable area', () => {
      editor = new MaxiEditor(container);
      expect(container.classList.contains('maxi')).toBe(true);
      expect(container.querySelector('.maxi-toolbar')).not.toBeNull();
      expect(editor.element).toBe(editor.view.dom);
      expect(editor.element.getAttribute('contenteditable')).toBe('true');
      expect(editor.element.getAttribute('role')).toBe('textbox');
      expect(editor.element.getAttribute('aria-multiline')).toBe('true');
      expect(editor.element.getAttribute('aria-label')).toBe('Rich text editor');
    });

    it('applies height and width', () => {
      editor = new MaxiEditor(container, { height: '300px', width: '600px' });
      expect(container.querySelector('.maxi-scroll').style.height).toBe('300px');
      expect(container.style.width).toBe('600px');
      editor.setHeight('auto');
      expect(container.querySelector('.maxi-scroll').style.height).toBe('');
    });

    it('takes initial content from the element, or from config.content', () => {
      container.innerHTML = '<p>From element</p>';
      editor = new MaxiEditor(container);
      expect(html(editor)).toBe('<p>From element</p>');
      editor.destroy();

      editor = new MaxiEditor(container, { content: '<p>From config</p>' });
      expect(html(editor)).toBe('<p>From config</p>');
    });

    it('enhances a textarea and keeps its value in sync', () => {
      const textarea = document.createElement('textarea');
      textarea.value = '<p>Hello</p>';
      document.body.appendChild(textarea);
      editor = new MaxiEditor(textarea);
      expect(textarea.hidden).toBe(true);
      expect(html(editor)).toBe('<p>Hello</p>');

      editor.setContent('<p>Changed</p>');
      expect(textarea.value).toBe('<p>Changed</p>');

      editor.destroy();
      editor = null;
      expect(textarea.hidden).toBe(false);
      expect(document.querySelector('.maxi')).toBeNull();
    });

    it('MaxiEditor.set accepts a selector or element and throws when missing', () => {
      container.id = 'ed';
      editor = MaxiEditor.set('#ed');
      expect(editor).toBeInstanceOf(MaxiEditor);
      expect(() => MaxiEditor.set('#missing')).toThrow('Editor element not found');
    });

    it('treats an explicit undefined option as the default', () => {
      editor = new MaxiEditor(container, { toolbar: undefined, sanitize: undefined });
      expect(editor.config.sanitize).toBe(true);
      expect(editor.toolbar.getButton('bold')).not.toBeNull();
    });
  });

  describe('content', () => {
    beforeEach(() => { editor = new MaxiEditor(container); });

    it('round-trips common HTML', () => {
      [sampleHTML.simple, sampleHTML.formatted, sampleHTML.withHeadings, sampleHTML.withLink].forEach(source => {
        editor.setContent(source);
        expect(html(editor)).toBe(source);
      });
      editor.setContent(sampleHTML.withList);
      expect(html(editor)).toBe('<ul><li><p>Item 1</p></li><li><p>Item 2</p></li><li><p>Item 3</p></li></ul>');
    });

    it('returns an empty string for an empty document', () => {
      editor.setContent('');
      expect(html(editor)).toBe('');
      expect(editor.isEmpty()).toBe(true);
    });

    it('sanitizes content and drops unsafe URLs', () => {
      editor.setContent('<script>alert(1)</script><p onclick="x()">Safe <a href="javascript:alert(1)">link</a></p><img src="x" onerror="alert(1)">');
      const out = html(editor);
      expect(out).not.toMatch(/script|onclick|onerror|javascript/i);
      expect(out).toContain('Safe');
    });

    it('converts legacy markup (b, i, font color, div)', () => {
      editor.setContent('<div><b>B</b> <i>I</i> <font color="#ff0000">R</font> <strike>S</strike></div>');
      expect(html(editor)).toBe('<p><strong>B</strong> <em>I</em> <span style="color: #ff0000">R</span> <s>S</s></p>');
    });

    it('rejects unsafe colours and fonts in styles', () => {
      editor.setContent('<p><span style="color: url(javascript:alert(1))">x</span><span style="font-family: expression(alert(1))">y</span></p>');
      expect(html(editor)).toBe('<p>xy</p>');
    });

    it('supports JSON and plain text', () => {
      editor.setContent('<h2>Title</h2><p>Body</p>');
      const json = editor.getJSON();
      expect(json.type).toBe('doc');
      editor.setContent('');
      editor.setJSON(json);
      expect(html(editor)).toBe('<h2>Title</h2><p>Body</p>');
      expect(editor.getText()).toBe('Title\n\nBody');
    });

    it('computes statistics', () => {
      editor.setContent('<p>Hello world. How are you?</p><p>Second one.</p><p></p>');
      const stats = editor.getStats();
      expect(stats.words).toBe(7);
      expect(stats.paragraphs).toBe(2);
      expect(stats.sentences).toBe(3);
      expect(stats.readingTimeMinutes).toBe(1);
      editor.setContent('');
      expect(editor.getStats().words).toBe(0);
    });
  });

  describe('commands', () => {
    beforeEach(() => {
      editor = new MaxiEditor(container, { content: '<p>Hello world</p><p>Second line</p>' });
    });

    it('toggles inline marks', () => {
      selectText(editor, 'world');
      editor.executeCommand('bold');
      editor.executeCommand('italic');
      editor.executeCommand('underline');
      editor.executeCommand('strikethrough');
      expect(html(editor)).toContain('<strong><em><u><s>world</s></u></em></strong>');
      editor.executeCommand('bold');
      expect(html(editor)).not.toContain('<strong>');
      // Inline code replaces other formatting
      editor.executeCommand('code');
      expect(html(editor)).toContain('<p>Hello <code>world</code></p>');
    });

    it('changes block types, accepting v2 values', () => {
      cursorIn(editor, 'Hello');
      editor.executeCommand('formatBlock', 'H1');
      expect(html(editor)).toMatch(/^<h1>Hello world<\/h1>/);
      editor.executeCommand('formatBlock', '<h3>');
      expect(html(editor)).toMatch(/^<h3>/);
      editor.executeCommand('blockquote');
      expect(html(editor)).toMatch(/^<blockquote><p>Hello world<\/p><\/blockquote>/);
      editor.executeCommand('formatBlock', 'p');
      expect(html(editor)).toMatch(/^<p>Hello world<\/p>/);
      editor.executeCommand('codeBlock');
      expect(html(editor)).toMatch(/^<pre><code>Hello world<\/code><\/pre>/);
      editor.executeCommand('codeBlock');
      expect(html(editor)).toMatch(/^<p>Hello world<\/p>/);
    });

    it('aligns and indents paragraphs', () => {
      cursorIn(editor, 'Hello');
      editor.executeCommand('justifyCenter');
      expect(html(editor)).toMatch(/^<p style="text-align: center">/);
      editor.executeCommand('indent');
      expect(html(editor)).toMatch(/^<p style="text-align: center; margin-left: 32px" data-indent="1">/);
      editor.executeCommand('outdent');
      editor.executeCommand('justifyLeft');
      expect(html(editor)).toMatch(/^<p>Hello world<\/p>/);
    });

    it('creates, switches and removes lists', () => {
      cursorIn(editor, 'Hello');
      editor.executeCommand('insertUnorderedList');
      expect(html(editor)).toMatch(/^<ul><li><p>Hello world<\/p><\/li><\/ul>/);
      editor.executeCommand('insertOrderedList');
      expect(html(editor)).toMatch(/^<ol><li><p>Hello world<\/p><\/li><\/ol>/);
      editor.executeCommand('insertOrderedList');
      expect(html(editor)).toMatch(/^<p>Hello world<\/p>/);
    });

    it('merges a new list item into a neighbouring list', () => {
      editor.setContent('<ul><li><p>One</p></li></ul><p>Two</p><ul><li><p>Three</p></li></ul>');
      cursorIn(editor, 'Two');
      editor.executeCommand('insertUnorderedList');
      expect(html(editor)).toBe('<ul><li><p>One</p></li><li><p>Two</p></li><li><p>Three</p></li></ul>');
    });

    it('sets and removes links, refusing unsafe URLs', () => {
      selectText(editor, 'world');
      expect(editor.executeCommand('setLink', { href: 'javascript:alert(1)' })).toBe(false);
      editor.executeCommand('setLink', { href: 'https://example.com', target: '_blank' });
      expect(html(editor)).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer">world</a>');
      cursorIn(editor, 'world');
      editor.executeCommand('unsetLink');
      expect(html(editor)).not.toContain('<a');
    });

    it('applies colours, highlight and fonts', () => {
      selectText(editor, 'Hello');
      editor.executeCommand('setTextColor', '#dc2626');
      editor.executeCommand('setHighlight', '#fef08a');
      editor.executeCommand('fontName', 'Georgia, serif');
      const out = html(editor);
      expect(out).toContain('color: #dc2626');
      expect(out).toContain('<mark style="background-color: #fef08a">');
      expect(out).toContain('font-family: Georgia, serif');
      expect(editor.executeCommand('setTextColor', 'red; background: url(x)')).toBe(false);
    });

    it('clears formatting but keeps links', () => {
      editor.setContent('<p><strong><a href="https://a.b">Link</a></strong> <em>text</em></p>');
      selectText(editor, 'Link');
      const { doc } = editor.state;
      editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(doc, 1, doc.content.size - 1)));
      editor.executeCommand('clearFormatting');
      expect(html(editor)).toBe('<p><a href="https://a.b">Link</a> text</p>');
    });

    it('undoes and redoes, also through the v2 history facade', () => {
      selectText(editor, 'world');
      editor.executeCommand('bold');
      expect(editor.history.canUndo()).toBe(true);
      editor.executeCommand('undo');
      expect(html(editor)).not.toContain('<strong>');
      expect(editor.history.canRedo()).toBe(true);
      editor.history.redo();
      expect(html(editor)).toContain('<strong>world</strong>');
      editor.history.clear();
      expect(editor.history.canUndo()).toBe(false);
    });

    it('does not record setContent in history by default', () => {
      editor.setContent('<p>Replaced</p>');
      expect(editor.history.canUndo()).toBe(false);
      editor.setContent('<p>Again</p>', { addToHistory: true });
      expect(editor.history.canUndo()).toBe(true);
      editor.setContent('<p>Third</p>', { addToHistory: true });
      expect(editor.history.depth()).toBe(2);
    });

    it('inserts a horizontal rule', () => {
      cursorIn(editor, 'Hello');
      editor.executeCommand('insertHorizontalRule');
      expect(html(editor)).toContain('<hr>');
    });

    it('registers custom commands', () => {
      const handler = jest.fn(() => 'ok');
      editor.registerCommand('custom', handler);
      expect(editor.executeCommand('custom', 42)).toBe('ok');
      expect(handler).toHaveBeenCalledWith(42, editor);
    });

    it('returns false for unknown commands', () => {
      const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
      expect(editor.executeCommand('nope')).toBe(false);
      spy.mockRestore();
    });
  });

  describe('toolbar', () => {
    it('renders configured items, aliases and automatic separators', () => {
      editor = new MaxiEditor(container, {
        toolbar: ['undo', 'redo', 'headingSelector', 'bold', 'italic', 'justifyLeft', 'bulletList', 'quote']
      });
      const toolbar = container.querySelector('.maxi-toolbar');
      expect(toolbar.getAttribute('role')).toBe('toolbar');
      expect(toolbar.querySelectorAll('.maxi-sep').length).toBe(5);
      expect(editor.toolbar.getButton('bulletList')).not.toBeNull();
      expect(editor.toolbar.getButton('quote').getAttribute('aria-label')).toMatch(/^Quote/);
      // One tab stop (roving tabindex)
      expect(toolbar.querySelectorAll('.maxi-btn[tabindex="0"]').length).toBe(1);
    });

    it('honours explicit separators', () => {
      editor = new MaxiEditor(container, { toolbar: ['bold', '|', 'italic', 'underline'] });
      expect(container.querySelectorAll('.maxi-sep').length).toBe(1);
    });

    it('reflects state with aria-pressed and disabled', () => {
      editor = new MaxiEditor(container, { toolbar: ['undo', 'bold'], content: '<p>Hello world</p>' });
      const undoBtn = editor.toolbar.getButton('undo');
      const boldBtn = editor.toolbar.getButton('bold');
      expect(undoBtn.disabled).toBe(true);
      expect(boldBtn.getAttribute('aria-pressed')).toBe('false');
      selectText(editor, 'world');
      boldBtn.click();
      expect(boldBtn.getAttribute('aria-pressed')).toBe('true');
      expect(undoBtn.disabled).toBe(false);
    });

    it('shows the current block type in the heading selector', () => {
      editor = new MaxiEditor(container, { toolbar: ['headingSelector'], content: '<h2>Title</h2>' });
      cursorIn(editor, 'Title');
      expect(editor.toolbar.getButton('headingSelector').textContent).toContain('Heading 2');
    });

    it('opens the block menu and applies a choice', () => {
      editor = new MaxiEditor(container, { toolbar: ['headingSelector'], content: '<p>Text</p>' });
      cursorIn(editor, 'Text');
      editor.toolbar.getButton('headingSelector').click();
      const items = [...document.querySelectorAll('.maxi-menu .maxi-menu-item')];
      expect(items.length).toBe(9);
      items.find(i => i.textContent.includes('Heading 1')).click();
      expect(html(editor)).toBe('<h1>Text</h1>');
    });

    it('warns about unknown items', () => {
      const spy = jest.spyOn(console, 'warn').mockImplementation(() => {});
      editor = new MaxiEditor(container, { toolbar: ['bold', 'insertTable'] });
      expect(spy).toHaveBeenCalledWith(expect.stringContaining('"insertTable"'));
      spy.mockRestore();
    });

    it('moves focus with arrow keys', () => {
      editor = new MaxiEditor(container, { toolbar: ['bold', 'italic', 'underline'] });
      const [b, i] = container.querySelectorAll('.maxi-toolbar .maxi-btn');
      b.focus();
      b.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      expect(document.activeElement).toBe(i);
      expect(i.tabIndex).toBe(0);
      expect(b.tabIndex).toBe(-1);
    });
  });

  describe('keyboard', () => {
    it('normalizes v2 shortcut syntax', () => {
      expect(normalizeShortcut('Ctrl+Shift+B')).toBe('Mod-Shift-b');
      expect(normalizeShortcut('cmd+k')).toBe('Mod-k');
      expect(normalizeShortcut('Mod-Alt-1')).toBe('Mod-Alt-1');
      expect(normalizeShortcut('Shift+Alt+Ctrl+x')).toBe('Mod-Alt-Shift-x');
    });

    it('lists shortcuts only for available commands', () => {
      editor = new MaxiEditor(container);
      const shortcuts = editor.keyboardHandler.getShortcuts().map(s => s.command);
      expect(shortcuts).toContain('bold');
      expect(shortcuts).not.toContain('insertLink');
    });

    it('accepts custom shortcuts', () => {
      editor = new MaxiEditor(container, { customShortcuts: { 'Ctrl+Shift+H': 'heading2' } });
      expect(editor.keyboardHandler.hasShortcut('Mod-Shift-h')).toBe(true);
    });
  });

  describe('events, read-only and theme', () => {
    it('calls onChange and on("change") listeners', () => {
      const onChange = jest.fn();
      editor = new MaxiEditor(container, { onChange });
      const listener = jest.fn();
      const off = editor.on('change', listener);
      editor.setContent('<p>One</p>');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(listener).toHaveBeenCalledWith(editor, expect.any(Object));
      off();
      editor.setContent('<p>Two</p>', { emitChange: false });
      editor.setContent('<p>Three</p>');
      expect(listener).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledTimes(2);
    });

    it('supports read-only mode', () => {
      editor = new MaxiEditor(container, { readOnly: true, content: '<p>Locked</p>', toolbar: ['bold', 'fullscreen'] });
      expect(editor.element.getAttribute('contenteditable')).toBe('false');
      expect(editor.toolbar.getButton('bold').disabled).toBe(true);
      expect(editor.toolbar.getButton('fullscreen').disabled).toBe(false);
      selectText(editor, 'Locked');
      expect(editor.executeCommand('bold')).toBe(false);
      editor.setReadOnly(false);
      expect(editor.element.getAttribute('contenteditable')).toBe('true');
      expect(editor.executeCommand('bold')).toBe(true);
    });

    it('applies the theme and accent colour', () => {
      editor = new MaxiEditor(container, { theme: 'dark', accentColor: '#0ea5e9' });
      expect(container.dataset.maxiTheme).toBe('dark');
      expect(container.style.getPropertyValue('--maxi-accent')).toBe('#0ea5e9');
      editor.setTheme('light');
      expect(container.dataset.maxiTheme).toBe('light');
    });

    it("theme 'class' follows a dark class on <html>, until the theme or editor changes", async () => {
      const html = document.documentElement;
      const flush = () => new Promise(resolve => setTimeout(resolve, 0)); // MutationObserver runs after the change
      html.classList.add('dark');
      try {
        editor = new MaxiEditor(container, { theme: 'class' });
        expect(container.dataset.maxiTheme).toBe('dark');

        html.classList.remove('dark');
        await flush();
        expect(container.dataset.maxiTheme).toBe('light');

        html.classList.add('other'); // unrelated classes are ignored
        html.classList.add('dark');
        await flush();
        expect(container.dataset.maxiTheme).toBe('dark');

        // Another theme stops following the class
        editor.setTheme('light');
        html.classList.remove('dark');
        html.classList.add('dark');
        await flush();
        expect(container.dataset.maxiTheme).toBe('light');
        expect(editor._classObserver).toBeNull();

        // ...and following again starts again; destroying stops it
        editor.setTheme('class');
        expect(container.dataset.maxiTheme).toBe('dark');
        editor.destroy();
        expect(editor._classObserver).toBeNull();
        editor = null;
      } finally {
        html.classList.remove('dark', 'other');
      }
    });

    it('toggles full screen', () => {
      editor = new MaxiEditor(container, { toolbar: ['fullscreen'] });
      editor.executeCommand('fullscreen');
      expect(container.classList.contains('is-fullscreen')).toBe(true);
      expect(editor.toolbar.getButton('fullscreen').getAttribute('aria-pressed')).toBe('true');
      editor.toggleFullscreen(false);
      expect(container.classList.contains('is-fullscreen')).toBe(false);
    });

    it('shows a placeholder only when empty', () => {
      editor = new MaxiEditor(container, { placeholder: 'Write here' });
      expect(container.querySelector('[data-placeholder="Write here"]')).not.toBeNull();
      editor.setContent('<p>Text</p>');
      expect(container.querySelector('[data-placeholder]')).toBeNull();
    });

    it('renders the status bar when enabled', () => {
      editor = new MaxiEditor(container, { statusBar: true, content: '<p>One two three</p>' });
      expect(container.querySelector('.maxi-status').textContent).toContain('3 words');
    });
  });

  describe('destroy', () => {
    it('restores the element with the current content and cleans up', () => {
      editor = new MaxiEditor(container, { content: '<p>Keep me</p>', toolbar: ['bold', 'headingSelector'] });
      editor.toolbar.getButton('headingSelector').click();
      expect(document.querySelector('.maxi-float')).not.toBeNull();
      const onDestroy = jest.fn();
      editor.on('destroy', onDestroy);
      editor.destroy();
      expect(onDestroy).toHaveBeenCalled();
      expect(container.innerHTML).toBe('<p>Keep me</p>');
      expect(container.classList.contains('maxi')).toBe(false);
      expect(document.querySelector('.maxi-float')).toBeNull();
      expect(editor.element).toBeNull();
      editor.destroy(); // safe to call twice
      editor = null;
    });

    it('can be re-created on the same element', () => {
      editor = new MaxiEditor(container, { content: '<p>Round</p>' });
      editor.destroy();
      editor = new MaxiEditor(container);
      expect(html(editor)).toBe('<p>Round</p>');
      expect(container.querySelectorAll('.maxi-toolbar').length).toBe(1);
    });
  });
});
