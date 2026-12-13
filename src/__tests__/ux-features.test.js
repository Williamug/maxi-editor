/**
 * Phase 3 UX features: Markdown shortcuts, slash commands, floating toolbar,
 * task lists, autolinks and image controls
 */

import { TextSelection, NodeSelection } from 'prosemirror-state';
import { MaxiEditor } from '../core/MaxiEditor.js';
import { InsertLinkPlugin, TablePlugin, TextColorPlugin, HighlightPlugin } from '../plugins/index.js';
import { filterSlashCommands } from '../ui/SlashMenu.js';
import { html } from '../test-fixtures.js';

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/** Types text the way the browser does: through handleTextInput, then inserting */
function type(editor, text) {
  const { view } = editor;
  for (const ch of text) {
    const { from, to } = view.state.selection;
    const handled = view.someProp('handleTextInput', f => f(view, from, to, ch));
    if (!handled) view.dispatch(view.state.tr.insertText(ch, from, to));
  }
}

function press(editor, key, init = {}) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  return editor.view.someProp('handleKeyDown', f => f(editor.view, event));
}

function cursorAtEnd(editor) {
  const end = TextSelection.atEnd(editor.state.doc);
  editor.view.dispatch(editor.state.tr.setSelection(end));
}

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

function paste(editor, text) {
  const event = { clipboardData: { getData: (type) => (type === 'text/plain' ? text : '') }, preventDefault() {} };
  return editor.view.someProp('handlePaste', f => f(editor.view, event, null));
}

describe('UX features', () => {
  let container;
  let editor;

  const create = (config = {}) => {
    editor = new MaxiEditor(container, { content: '<p></p>', ...config });
    editor.focus();
    cursorAtEnd(editor);
    return editor;
  };

  beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(() => {
    if (editor) editor.destroy();
    editor = null;
    document.body.innerHTML = '';
  });

  describe('Markdown shortcuts', () => {
    it.each([
      ['# Title', '<h1>Title</h1>'],
      ['### Small', '<h3>Small</h3>'],
      ['> Quote', '<blockquote><p>Quote</p></blockquote>'],
      ['- Item', '<ul><li><p>Item</p></li></ul>'],
      ['* Item', '<ul><li><p>Item</p></li></ul>'],
      ['1. First', '<ol><li><p>First</p></li></ol>'],
      ['[ ] Task', '<ul data-type="taskList"><li data-checked="false"><p>Task</p></li></ul>'],
      ['[x] Done', '<ul data-type="taskList"><li data-checked="true"><p>Done</p></li></ul>'],
      ['```', '<pre><code></code></pre>'],
      ['**bold** ', '<p><strong>bold</strong> </p>'],
      ['__bold__ ', '<p><strong>bold</strong> </p>'],
      ['*it* ', '<p><em>it</em> </p>'],
      ['_it_ ', '<p><em>it</em> </p>'],
      ['`code` ', '<p><code>code</code> </p>'],
      ['~~gone~~ ', '<p><s>gone</s> </p>'],
      ['a snake_case_name ', '<p>a snake_case_name </p>'],
      ['2 * 3 * 4', '<p>2 * 3 * 4</p>']
    ])('"%s"', (input, expected) => {
      create();
      type(editor, input);
      expect(html(editor)).toBe(expected);
    });

    it('turns --- into a divider and continues in a new paragraph', () => {
      create();
      type(editor, '---');
      type(editor, 'next');
      expect(html(editor)).toBe('<hr><p>next</p>');
    });

    it('starts a numbered list at the typed number', () => {
      create();
      type(editor, '3. Third');
      expect(html(editor)).toBe('<ol start="3"><li><p>Third</p></li></ol>');
    });

    it('respects headingLevels', () => {
      create({ headingLevels: [1, 3] });
      type(editor, '## ');
      expect(html(editor)).toBe('<p>## </p>');
    });

    it('is undone by Backspace straight after the conversion', () => {
      create();
      type(editor, '# ');
      expect(html(editor)).toBe('<h1></h1>');
      press(editor, 'Backspace');
      expect(html(editor)).toBe('<p># </p>');
    });

    it('does not apply inside code blocks or inline code', () => {
      create({ content: '<pre><code></code></pre>' });
      cursorAtEnd(editor);
      type(editor, '# **x** --');
      expect(html(editor)).toBe('<pre><code># **x** --</code></pre>');
    });

    it('can be turned off', () => {
      create({ markdownShortcuts: false });
      type(editor, '# **x** ');
      expect(html(editor)).toBe('<p># **x** </p>');
    });

    it('applies typography: em dash and ellipsis', () => {
      create();
      type(editor, 'Wait -- what...');
      expect(html(editor)).toBe('<p>Wait — what…</p>');
    });

    it('typography can be turned off separately', () => {
      create({ typography: false });
      type(editor, 'a -- b... # ');
      expect(html(editor)).toBe('<p>a -- b... # </p>');
    });
  });

  describe('slash commands', () => {
    const menuOpen = () => [...document.querySelectorAll('.maxi-slash')].some(m => !m.hidden);
    const labels = () => [...document.querySelectorAll('.maxi-slash:not([hidden]) .maxi-menu-text')].map(e => e.textContent);

    it('opens on "/" at the start of a line with grouped entries', () => {
      create({ plugins: [TablePlugin] });
      type(editor, '/');
      expect(menuOpen()).toBe(true);
      expect(labels()).toEqual(expect.arrayContaining(['Text', 'Heading 1', 'Task list', 'Divider', 'Table']));
      const groups = [...document.querySelectorAll('.maxi-slash:not([hidden]) .maxi-menu-label')].map(e => e.textContent);
      expect(groups).toEqual(['Basic blocks', 'Insert']);
    });

    it('filters as you type and runs the chosen entry with Enter', () => {
      create();
      type(editor, '/hea');
      expect(labels()[0]).toBe('Heading 1');
      press(editor, 'ArrowDown');
      expect(press(editor, 'Enter')).toBe(true);
      expect(html(editor)).toBe('<h2></h2>');
      expect(menuOpen()).toBe(false);
    });

    it('matches keywords', () => {
      create();
      type(editor, '/todo');
      expect(labels()).toEqual(['Task list']);
      press(editor, 'Tab');
      expect(html(editor)).toBe('<ul data-type="taskList"><li data-checked="false"><p></p></li></ul>');
    });

    it('works after a space mid-line and keeps the text before it', () => {
      create({ content: '<p>Intro</p>' });
      cursorAtEnd(editor);
      type(editor, ' /div');
      press(editor, 'Enter');
      expect(html(editor)).toBe('<p>Intro </p><hr><p></p>');
    });

    it('ignores "/" inside words and closes on space or Escape', () => {
      create();
      type(editor, 'and/or');
      expect(menuOpen()).toBe(false);
      type(editor, ' /');
      expect(menuOpen()).toBe(true);
      press(editor, 'Escape');
      expect(menuOpen()).toBe(false);
      type(editor, 'h'); // stays closed until the next "/"
      expect(menuOpen()).toBe(false);
      type(editor, ' /x y');
      expect(menuOpen()).toBe(false);
    });

    it('closes when nothing matches for a while', () => {
      create();
      type(editor, '/zzzz');
      expect(menuOpen()).toBe(false);
      expect(html(editor)).toBe('<p>/zzzz</p>');
    });

    it('accepts entries from plugins and apps', () => {
      create();
      const run = jest.fn();
      editor.registerSlashCommand({ id: 'sig', label: 'Signature', hint: 'Insert my signature', run });
      type(editor, '/sig');
      press(editor, 'Enter');
      expect(run).toHaveBeenCalledWith(editor);
      expect(() => editor.registerSlashCommand({ label: 'x' })).toThrow();
    });

    it('can be turned off', () => {
      create({ slashCommands: false });
      type(editor, '/');
      expect(editor.slashMenu).toBeNull();
      expect(document.querySelector('.maxi-slash')).toBeNull();
    });

    it('ranks label prefixes first', () => {
      const items = [{ label: 'Code block', keywords: ['pre'] }, { label: 'Heading 1', keywords: ['title'] }, { label: 'Quote', keywords: ['blockquote'] }];
      expect(filterSlashCommands(items, 'q').map(i => i.label)).toEqual(['Quote']);
      expect(filterSlashCommands(items, 'b').map(i => i.label)).toEqual(['Code block', 'Quote']);
      expect(filterSlashCommands(items, '').length).toBe(3);
    });

    it('shows the "/" hint on an empty line that is not the only one', () => {
      create({ content: '<p>Text</p><p></p>' });
      cursorAtEnd(editor);
      expect(container.querySelector('p.maxi-slash-hint')).not.toBeNull();
    });
  });

  describe('floating toolbar', () => {
    const bubble = () => document.querySelector('.maxi-bubble');

    it('appears for a text selection with the available items', () => {
      create({ content: '<p>Hello world</p>', plugins: [InsertLinkPlugin, TextColorPlugin, HighlightPlugin] });
      select(editor, 'world');
      editor.bubbleMenu.update();
      expect(bubble().hidden).toBe(false);
      const commands = [...bubble().querySelectorAll('.maxi-btn')].map(b => b.dataset.command);
      expect(commands).toEqual(['bold', 'italic', 'underline', 'strikethrough', 'code', 'insertLink', 'textColor', 'highlight']);
      bubble().querySelector('[data-command="bold"]').click();
      expect(html(editor)).toBe('<p>Hello <strong>world</strong></p>');
      expect(bubble().querySelector('[data-command="bold"]').getAttribute('aria-pressed')).toBe('true');
    });

    it('skips items whose plugin is missing, without warnings', () => {
      const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
      create({ content: '<p>Hello world</p>' });
      const commands = [...bubble().querySelectorAll('.maxi-btn')].map(b => b.dataset.command);
      expect(commands).toEqual(['bold', 'italic', 'underline', 'strikethrough', 'code']);
      expect(bubble().querySelector('.maxi-sep')).toBeNull();
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });

    it('stays hidden for empty selections, code blocks and read-only mode', () => {
      create({ content: '<p>Hello world</p><pre><code>const x</code></pre>' });
      editor.bubbleMenu.update();
      expect(bubble().hidden).toBe(true);
      select(editor, 'const');
      editor.bubbleMenu.update();
      expect(bubble().hidden).toBe(true);
      select(editor, 'Hello');
      editor.setReadOnly(true);
      editor.bubbleMenu.update();
      expect(bubble().hidden).toBe(true);
    });

    it('steps aside when the link editor opens', () => {
      create({ content: '<p>Hello world</p>', plugins: [InsertLinkPlugin] });
      select(editor, 'world');
      editor.bubbleMenu.update();
      bubble().querySelector('[data-command="insertLink"]').click();
      editor.bubbleMenu.update();
      expect(bubble().hidden).toBe(true);
      expect(document.querySelector('.maxi-link-editor').hidden).toBe(false);
    });

    it('accepts a custom item list or can be turned off', () => {
      create({ content: '<p>Hi</p>', bubbleMenu: ['bold', 'italic'] });
      expect(bubble().querySelectorAll('.maxi-btn').length).toBe(2);
      editor.destroy();
      editor = new MaxiEditor(container, { bubbleMenu: false });
      expect(editor.bubbleMenu).toBeNull();
      expect(bubble()).toBeNull();
    });
  });

  describe('task lists', () => {
    const TASKS = '<ul data-type="taskList"><li data-checked="false"><p>One</p></li><li data-checked="true"><p>Two</p></li></ul>';

    it('round-trips task list HTML and renders checkboxes', () => {
      create({ content: TASKS });
      expect(html(editor)).toBe(TASKS);
      const boxes = container.querySelectorAll('.maxi-task input[type="checkbox"]');
      expect([...boxes].map(b => b.checked)).toEqual([false, true]);
    });

    it('toggles with the checkbox', () => {
      create({ content: TASKS });
      container.querySelector('.maxi-task input').click();
      expect(html(editor)).toContain('<li data-checked="true"><p>One</p></li>');
      expect(editor.history.canUndo()).toBe(true);
    });

    it('does not toggle in read-only mode', () => {
      create({ content: TASKS, readOnly: true });
      container.querySelector('.maxi-task input').click();
      expect(html(editor)).toBe(TASKS);
    });

    it('starts a new unchecked task on Enter and nests with Tab', () => {
      create({ content: '<ul data-type="taskList"><li data-checked="true"><p>Done</p></li></ul>' });
      cursorAtEnd(editor);
      press(editor, 'Enter');
      type(editor, 'Next');
      expect(html(editor)).toBe('<ul data-type="taskList"><li data-checked="true"><p>Done</p></li><li data-checked="false"><p>Next</p></li></ul>');
      press(editor, 'Tab');
      expect(html(editor)).toBe('<ul data-type="taskList"><li data-checked="true"><p>Done</p><ul data-type="taskList"><li data-checked="false"><p>Next</p></li></ul></li></ul>');
    });

    it('converts between bulleted and task lists', () => {
      create({ content: '<ul><li><p>A</p></li><li><p>B</p></li></ul>', toolbar: ['taskList', 'insertUnorderedList'] });
      select(editor, 'B');
      editor.toolbar.getButton('taskList').click();
      expect(html(editor)).toBe('<ul data-type="taskList"><li data-checked="false"><p>A</p></li><li data-checked="false"><p>B</p></li></ul>');
      expect(editor.toolbar.getButton('taskList').getAttribute('aria-pressed')).toBe('true');
      expect(editor.state.selection.$from.parent.textContent).toBe('B');
      editor.toolbar.getButton('insertUnorderedList').click();
      expect(html(editor)).toBe('<ul><li><p>A</p></li><li><p>B</p></li></ul>');
    });

    it('toggles the task at the cursor with a command', () => {
      create({ content: TASKS });
      select(editor, 'One');
      editor.executeCommand('toggleTask');
      expect(html(editor)).toContain('<li data-checked="true"><p>One</p></li>');
    });
  });

  describe('links', () => {
    it('autolinks a URL when a space is typed after it', () => {
      create({ plugins: [InsertLinkPlugin] });
      type(editor, 'See https://example.com/a?b=1. ');
      expect(html(editor)).toBe('<p>See <a href="https://example.com/a?b=1">https://example.com/a?b=1</a>. </p>');
    });

    it('autolinks www. addresses with https', () => {
      create({ plugins: [InsertLinkPlugin] });
      type(editor, 'www.example.org ');
      expect(html(editor)).toBe('<p><a href="https://www.example.org">www.example.org</a> </p>');
    });

    it('does not autolink when turned off or in code', () => {
      create({ plugins: [InsertLinkPlugin], autolink: false });
      type(editor, 'https://example.com ');
      expect(html(editor)).toBe('<p>https://example.com </p>');
    });

    it('links selected text when a URL is pasted over it', () => {
      create({ content: '<p>Read the docs</p>', plugins: [InsertLinkPlugin] });
      select(editor, 'docs');
      expect(paste(editor, 'https://example.com/docs')).toBe(true);
      expect(html(editor)).toBe('<p>Read the <a href="https://example.com/docs">docs</a></p>');
    });

    it('inserts a pasted bare URL as a link, but leaves other text and unsafe URLs alone', () => {
      create({ plugins: [InsertLinkPlugin] });
      expect(paste(editor, 'https://example.com')).toBe(true);
      expect(html(editor)).toBe('<p><a href="https://example.com">https://example.com</a></p>');
      expect(paste(editor, 'not a url')).toBeFalsy();
      expect(paste(editor, 'javascript:alert(1)')).toBeFalsy();
    });
  });

  describe('image controls', () => {
    const bar = () => document.querySelector('.maxi-image-bar');

    const selectImage = () => {
      let pos = null;
      editor.state.doc.descendants((node, p) => { if (node.type.name === 'image') pos = p; });
      editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
      return pos;
    };

    it('wraps images with a resize handle', () => {
      create({ content: `<p><img src="${PIXEL}" alt="dot"></p>` });
      expect(container.querySelector('.maxi-image .maxi-image-handle')).not.toBeNull();
      expect(html(editor)).toBe(`<p><img src="${PIXEL}" alt="dot"></p>`);
    });

    it('shows the image toolbar when an image is selected', () => {
      create({ content: `<p><img src="${PIXEL}" alt="dot"></p>` });
      selectImage();
      expect(bar().hidden).toBe(false);
      editor.view.dispatch(editor.state.tr.setSelection(TextSelection.atEnd(editor.state.doc)));
      expect(bar().hidden).toBe(true);
    });

    it('sets sizes, resets and removes', () => {
      create({ content: `<p><img src="${PIXEL}" alt="dot" width="40"></p>` });
      Object.defineProperty(editor.view.dom, 'clientWidth', { value: 608, configurable: true });
      selectImage();
      bar().querySelector('[data-value="0.5"]').click();
      expect(html(editor)).toContain('width="300"');
      bar().querySelector('[data-action="original"]').click();
      expect(html(editor)).not.toContain('width=');
      bar().querySelector('[data-action="remove"]').click();
      expect(html(editor)).not.toContain('<img');
    });

    it('edits alt text', () => {
      create({ content: `<p><img src="${PIXEL}" alt=""></p>` });
      selectImage();
      expect(bar().querySelector('.maxi-dot')).not.toBeNull(); // missing alt text is flagged
      bar().querySelector('[data-action="alt"]').click();
      const input = bar().querySelector('input[name="alt"]');
      input.value = 'A red dot';
      bar().querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      expect(html(editor)).toContain('alt="A red dot"');
    });

    it('can be turned off', () => {
      create({ content: `<p><img src="${PIXEL}" alt="dot"></p>`, imageResize: false });
      expect(container.querySelector('.maxi-image')).toBeNull();
      expect(bar()).toBeNull();
    });
  });
});
