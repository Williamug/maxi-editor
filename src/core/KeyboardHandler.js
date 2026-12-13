/**
 * Keyboard shortcuts
 *
 * Maps key combinations to registered command names and exposes them as a
 * ProseMirror plugin. Shortcuts for commands that are not registered (e.g.
 * Mod-K without the link plugin) are ignored, so the key behaves normally.
 *
 * Key syntax follows ProseMirror: "Mod-b", "Mod-Shift-7", "Alt-ArrowUp".
 * "Mod" is Cmd on macOS and Ctrl elsewhere. The v2 syntax ("Ctrl+B",
 * "Cmd+Shift+Z") is accepted and converted.
 */

import { Plugin, PluginKey } from 'prosemirror-state';
import { keydownHandler } from 'prosemirror-keymap';

export const keyboardPluginKey = new PluginKey('maxiShortcuts');

const DEFAULT_SHORTCUTS = [
  ['Mod-b', 'bold', 'Bold'],
  ['Mod-i', 'italic', 'Italic'],
  ['Mod-u', 'underline', 'Underline'],
  ['Mod-Shift-x', 'strikethrough', 'Strikethrough'],
  ['Mod-e', 'code', 'Inline code'],
  ['Mod-z', 'undo', 'Undo'],
  ['Mod-Shift-z', 'redo', 'Redo'],
  ['Mod-y', 'redo', 'Redo'],
  ['Mod-k', 'insertLink', 'Insert link'],
  ['Mod-Shift-l', 'justifyLeft', 'Align left'],
  ['Mod-Shift-e', 'justifyCenter', 'Align center'],
  ['Mod-Shift-r', 'justifyRight', 'Align right'],
  ['Mod-Shift-j', 'justifyFull', 'Justify'],
  ['Mod-Shift-7', 'insertOrderedList', 'Numbered list'],
  ['Mod-Shift-8', 'insertUnorderedList', 'Bulleted list'],
  ['Mod-Shift-9', 'insertTaskList', 'Task list'],
  ['Mod-Shift-b', 'blockquote', 'Quote'],
  ['Mod-Alt-0', 'paragraph', 'Normal text'],
  ['Mod-Alt-1', 'heading1', 'Heading 1'],
  ['Mod-Alt-2', 'heading2', 'Heading 2'],
  ['Mod-Alt-3', 'heading3', 'Heading 3'],
  ['Mod-Alt-c', 'codeBlock', 'Code block'],
  ['Mod-]', 'indent', 'Increase indent'],
  ['Mod-[', 'outdent', 'Decrease indent'],
  // Tab only indents inside lists; elsewhere it moves focus as usual,
  // so keyboard users are never trapped in the editor.
  ['Tab', 'listIndent', 'Nest list item'],
  ['Shift-Tab', 'listOutdent', 'Un-nest list item']
];

/**
 * Converts "Ctrl+Shift+B" / "cmd+k" style keys to ProseMirror syntax.
 * @param {string} key
 * @returns {string}
 */
export function normalizeShortcut(key) {
  const parts = String(key).split(/[+-](?=.)/).map(p => p.trim()).filter(Boolean);
  const keyName = parts.pop() || '';
  const mods = parts.map(p => {
    const m = p.toLowerCase();
    if (['ctrl', 'control', 'cmd', 'command', 'meta', 'mod'].includes(m)) return 'Mod';
    if (['alt', 'option', 'opt'].includes(m)) return 'Alt';
    if (m === 'shift') return 'Shift';
    return p;
  });
  const name = keyName.length === 1 ? keyName.toLowerCase() : keyName;
  const order = ['Mod', 'Alt', 'Shift'];
  return [...order.filter(m => mods.includes(m)), name].join('-');
}

export class KeyboardHandler {
  /**
   * @param {MaxiEditor} editor
   * @param {Object<string, string>} customShortcuts - { 'Mod-Shift-t': 'insertTable' }
   * @param {boolean} enabled - Whether the default shortcuts are active
   */
  constructor(editor, customShortcuts = {}, enabled = true) {
    this.editor = editor;
    this.shortcuts = new Map();
    this.enabled = true;
    this._handler = null;

    if (enabled) {
      DEFAULT_SHORTCUTS.forEach(([key, command, description]) => this.register(key, command, description));
    }
    Object.entries(customShortcuts || {}).forEach(([key, command]) => this.register(key, command));
  }

  /**
   * @param {string} key - Key combination
   * @param {string|Function} command - Command name, or (editor) => boolean
   * @param {string} [description]
   */
  register(key, command, description = '') {
    const normalized = normalizeShortcut(key);
    this.shortcuts.set(normalized, { command, description, key: normalized });
    this._handler = null;
  }

  unregister(key) {
    this.shortcuts.delete(normalizeShortcut(key));
    this._handler = null;
  }

  hasShortcut(key) {
    return this.shortcuts.has(normalizeShortcut(key));
  }

  /** @returns {{key: string, command: string, description: string}[]} */
  getShortcuts() {
    return [...this.shortcuts.values()]
      .filter(s => typeof s.command !== 'string' || this.editor.commandRegistry.has(s.command))
      .map(({ key, command, description }) => ({ key, command: typeof command === 'string' ? command : '(function)', description }));
  }

  getShortcutsForCommand(command) {
    return [...this.shortcuts.values()].filter(s => s.command === command).map(s => s.key);
  }

  enable() { this.enabled = true; }
  disable() { this.enabled = false; }

  _buildHandler() {
    const bindings = {};
    this.shortcuts.forEach(({ command }, key) => {
      bindings[key] = () => {
        if (typeof command === 'function') return command(this.editor) !== false;
        if (!this.editor.commandRegistry.has(command)) return false;
        const handled = this.editor.executeCommand(command, null, { focus: false }) !== false;
        if (handled) this._announce(command);
        return handled;
      };
    });
    return keydownHandler(bindings);
  }

  /** Tells screen-reader users what a toggle shortcut did ("Bold on") */
  _announce(command) {
    const item = this.editor.toolbarItems.get(command);
    if (!item || typeof item.isActive !== 'function' || typeof this.editor.announce !== 'function') return;
    let active;
    try { active = item.isActive(this.editor); } catch (e) { return; }
    this.editor.announce(`${item.label} ${active ? 'on' : 'off'}`);
  }

  /** ProseMirror plugin that runs the shortcuts */
  plugin() {
    return new Plugin({
      key: keyboardPluginKey,
      props: {
        handleKeyDown: (view, event) => {
          if (!this.enabled) return false;
          if (!this._handler) this._handler = this._buildHandler();
          return this._handler(view, event);
        }
      }
    });
  }

  destroy() {
    this.shortcuts.clear();
    this._handler = null;
  }
}

export default KeyboardHandler;
