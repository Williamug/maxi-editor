/**
 * Slash commands
 *
 * Typing "/" at the start of a line or after a space opens a menu of blocks
 * to insert. Typing more filters it; arrow keys, Enter and Tab choose;
 * Escape closes it. Plugins add entries with editor.registerSlashCommand().
 *
 * Also shows a "Type / for commands" hint on the empty line being edited.
 */

import { Plugin, PluginKey, TextSelection } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';
import { Menu } from './Popover.js';

export const slashMenuKey = new PluginKey('maxiSlashMenu');

const TRIGGER = /(?:^|\s)\/([^\s/]{0,24})$/;

/** Built-in entries. `command`/`value` run through executeCommand. */
export function builtInSlashCommands(editor) {
  const levels = editor.config.headingLevels || [1, 2, 3, 4, 5, 6];
  const items = [
    { id: 'text', label: 'Text', hint: 'Plain paragraph', icon: 'pilcrow', keywords: ['paragraph', 'normal', 'p'], command: 'formatBlock', value: 'p' }
  ];
  [1, 2, 3].filter(l => levels.includes(l)).forEach(level => {
    items.push({ id: `h${level}`, label: `Heading ${level}`, hint: ['Large section heading', 'Medium section heading', 'Small section heading'][level - 1], icon: `heading${level}`, keywords: [`h${level}`, 'title', 'heading'], command: 'formatBlock', value: `h${level}` });
  });
  items.push(
    { id: 'bulletList', label: 'Bulleted list', hint: 'A simple list', icon: 'bulletList', keywords: ['ul', 'unordered', 'bullet'], command: 'insertUnorderedList' },
    { id: 'orderedList', label: 'Numbered list', hint: 'A list with numbers', icon: 'orderedList', keywords: ['ol', 'ordered', 'number'], command: 'insertOrderedList' },
    { id: 'taskList', label: 'Task list', hint: 'Track tasks with checkboxes', icon: 'checkList', keywords: ['todo', 'checkbox', 'checklist'], command: 'insertTaskList' },
    { id: 'quote', label: 'Quote', hint: 'Capture a quotation', icon: 'quote', keywords: ['blockquote', 'citation'], command: 'formatBlock', value: 'blockquote' },
    { id: 'codeBlock', label: 'Code block', hint: 'Code with monospace font', icon: 'codeBlock', keywords: ['pre', 'snippet', 'code'], command: 'formatBlock', value: 'pre' },
    { id: 'divider', label: 'Divider', hint: 'Separate sections', icon: 'divider', keywords: ['hr', 'rule', 'line', 'separator'], command: 'insertHorizontalRule' }
  );
  return items;
}

/**
 * Ranks entries for a query: label prefix first, then word prefix, then keywords.
 * @returns {Array}
 */
export function filterSlashCommands(items, query) {
  const q = query.toLowerCase();
  if (!q) return items;
  const scored = [];
  items.forEach((item, order) => {
    const label = item.label.toLowerCase();
    let score = -1;
    if (label.startsWith(q)) score = 3;
    else if (label.split(/\s+/).some(w => w.startsWith(q))) score = 2;
    else if ((item.keywords || []).some(k => k.toLowerCase().startsWith(q))) score = 1;
    else if (label.includes(q)) score = 0;
    if (score >= 0) scored.push({ item, score, order });
  });
  return scored.sort((a, b) => b.score - a.score || a.order - b.order).map(s => s.item);
}

export class SlashMenu {
  constructor(editor) {
    this.editor = editor;
    this.menu = new Menu(editor, { label: 'Insert block', className: 'maxi-slash' });
    // Focus stays in the editor while choosing, so point assistive tech at the highlighted entry
    this.menu.onHighlight = (item, index, element) => {
      const dom = this.editor.view && this.editor.view.dom;
      if (!dom || !this.isOpen) return;
      dom.setAttribute('aria-activedescendant', element.id);
      if (item && item.label !== this._announced) {
        this._announced = item.label;
        this.editor.announce(`${item.label}, ${index + 1} of ${this.menu.items.length}`);
      }
    };
    this.range = null;    // { from, to } of "/query"
    this.armed = false;   // a "/" was just typed
    this.active = false;
  }

  get isOpen() { return this.menu.isOpen; }

  /** Available entries (commands that exist right now) */
  items() {
    return [...this.editor.slashCommands.values()].filter(item =>
      typeof item.run === 'function' || this.editor.commandRegistry.has(item.command));
  }

  plugin() {
    const slash = this;
    return new Plugin({
      key: slashMenuKey,
      view: () => ({
        update: (view) => slash.update(view),
        destroy: () => slash.close()
      }),
      props: {
        handleTextInput(view, from, to, text) {
          if (text === '/') slash.armed = true;
          return false;
        },
        handleKeyDown(view, event) {
          if (!slash.isOpen) return false;
          if (event.key === 'Escape') {
            slash.close();
            return true;
          }
          if (event.key === 'Tab') {
            event.preventDefault();
            slash.choose(slash.menu.index);
            return true;
          }
          return slash.menu.handleKey(event);
        },
        decorations(state) {
          // "Type / for commands" on the current empty paragraph (shown only while focused, via CSS)
          const { selection, doc } = state;
          if (!selection.empty) return null;
          const parent = selection.$from.parent;
          if (parent.type.name !== 'paragraph' || parent.content.size !== 0) return null;
          if (doc.childCount === 1 && doc.firstChild === parent) return null; // the placeholder covers this
          const pos = selection.$from.before();
          return DecorationSet.create(doc, [Decoration.node(pos, pos + parent.nodeSize, { class: 'maxi-slash-hint' })]);
        }
      }
    });
  }

  update(view) {
    const state = view.state;
    const { selection } = state;
    const match = selection instanceof TextSelection && selection.empty && !selection.$from.parent.type.spec.code && !this.editor.isReadOnly()
      ? TRIGGER.exec(selection.$from.parent.textBetween(Math.max(0, selection.$from.parentOffset - 40), selection.$from.parentOffset, null, '￼'))
      : null;

    if (!match || (!this.active && !this.armed)) {
      this.armed = false;
      if (this.active) this.close();
      return;
    }
    this.armed = false;

    const query = match[1];
    const to = selection.from;
    const from = to - query.length - 1;
    const results = filterSlashCommands(this.items(), query);
    if (!results.length) {
      // Keep it open briefly for typos, then give up
      if (query.length > 3) this.close();
      else this._render(from, to, [], query);
      return;
    }
    this._render(from, to, results, query);
  }

  _render(from, to, results, query) {
    this.range = { from, to };
    const items = [];
    let group = null;
    results.forEach(item => {
      const itemGroup = item.group || 'Basic blocks';
      if (!query && itemGroup !== group) {
        items.push({ type: 'label', label: itemGroup });
        group = itemGroup;
      }
      items.push({ label: item.label, hint: item.hint, icon: item.icon || 'plus', rich: true, run: () => this._execute(item) });
    });

    const coords = this.editor.view.coordsAtPos(from);
    const rect = { left: coords.left, right: coords.right, top: coords.top, bottom: coords.bottom, width: 1, height: coords.bottom - coords.top };
    if (!this.active || !this.isOpen) {
      this.active = true;
      const dom = this.editor.view.dom;
      dom.setAttribute('aria-controls', this.menu.id);
      this.menu.popover.onHide = () => { this.active = false; this._clearAria(); };
      this.menu.open(rect, items, { focus: false, gap: 6 });
    } else {
      this.menu.setItems(items);
      this.menu._highlight(0, false);
      this.menu.popover.reposition(rect, { gap: 6 });
    }
    if (!results.length) {
      this.editor.view.dom.removeAttribute('aria-activedescendant');
      this._announced = null;
      this.editor.announce('No results');
    }
  }

  _clearAria() {
    this._announced = null;
    const dom = this.editor.view && this.editor.view.dom;
    if (!dom) return;
    dom.removeAttribute('aria-controls');
    dom.removeAttribute('aria-activedescendant');
  }

  choose(index) {
    if (this.menu.items[index]) this.menu._run(index);
  }

  _execute(item) {
    const { editor, range } = this;
    this.active = false;
    if (range) {
      const max = editor.state.doc.content.size;
      editor.view.dispatch(editor.state.tr.delete(Math.min(range.from, max), Math.min(range.to, max)));
    }
    if (typeof item.run === 'function') item.run(editor);
    else editor.executeCommand(item.command, item.value === undefined ? null : item.value);
    editor.focus();
  }

  close() {
    this.active = false;
    this.range = null;
    if (this.isOpen) this.menu.close();
    this._clearAria();
  }

  destroy() {
    this.menu.destroy();
  }
}
