/**
 * Built-in toolbar items
 *
 * An item definition:
 *   {
 *     label: string,              // accessible name / tooltip
 *     icon?: string,              // icon name from icons.js
 *     group: string,              // consecutive items of one group sit together
 *     command?: string,           // registered command to run on click
 *     value?: any,                // value passed to the command
 *     shortcut?: string,          // shown in the tooltip
 *     isActive?(editor): boolean, // aria-pressed state
 *     isEnabled?(editor): boolean,
 *     menu?(editor): Item[],      // makes the item a dropdown
 *     render?(button, editor),    // dynamic content (e.g. current block label)
 *     run?(editor, button),       // custom click behaviour
 *     className?: string,
 *     alwaysEnabled?: boolean     // stays usable in read-only mode
 *   }
 */

import { isMarkActive, currentBlockType, currentAlign, isInList, getMarkAttrs } from '../core/commands.js';
import { icon } from './icons.js';
import { escapeHTML } from '../core/Sanitizer.js';

export const BLOCK_TYPES = [
  { id: 'p', label: 'Normal text', icon: 'pilcrow', className: 'is-p', shortcut: 'Mod-Alt-0' },
  { id: 'h1', label: 'Heading 1', icon: 'heading', className: 'is-h1', shortcut: 'Mod-Alt-1' },
  { id: 'h2', label: 'Heading 2', icon: 'heading', className: 'is-h2', shortcut: 'Mod-Alt-2' },
  { id: 'h3', label: 'Heading 3', icon: 'heading', className: 'is-h3', shortcut: 'Mod-Alt-3' },
  { id: 'h4', label: 'Heading 4', icon: 'heading', className: 'is-h4' },
  { id: 'h5', label: 'Heading 5', icon: 'heading', className: 'is-h5' },
  { id: 'h6', label: 'Heading 6', icon: 'heading', className: 'is-h6' },
  { id: 'blockquote', label: 'Quote', icon: 'quote', className: 'is-quote', shortcut: 'Mod-Shift-b' },
  { id: 'pre', label: 'Code block', icon: 'codeBlock', className: 'is-code', shortcut: 'Mod-Alt-c' }
];

export const ALIGNMENTS = [
  { id: 'left', command: 'justifyLeft', label: 'Align left', icon: 'alignLeft', shortcut: 'Mod-Shift-l' },
  { id: 'center', command: 'justifyCenter', label: 'Align center', icon: 'alignCenter', shortcut: 'Mod-Shift-e' },
  { id: 'right', command: 'justifyRight', label: 'Align right', icon: 'alignRight', shortcut: 'Mod-Shift-r' },
  { id: 'justify', command: 'justifyFull', label: 'Justify', icon: 'alignJustify', shortcut: 'Mod-Shift-j' }
];

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** Formats "Mod-Shift-z" as "⌘⇧Z" (macOS) or "Ctrl+Shift+Z" */
export function formatShortcut(key) {
  if (!key) return '';
  const parts = key.split('-');
  const name = parts.pop();
  const label = name.length === 1 ? name.toUpperCase() : name;
  if (isMac) {
    const map = { Mod: '⌘', Alt: '⌥', Shift: '⇧', Ctrl: '⌃' };
    return parts.map(p => map[p] || p).join('') + label;
  }
  const map = { Mod: 'Ctrl', Alt: 'Alt', Shift: 'Shift', Ctrl: 'Ctrl' };
  return [...parts.map(p => map[p] || p), label].join('+');
}

const mark = (name) => (editor) => isMarkActive(editor.state, editor.schema.marks[name]);
const can = (command) => (editor) => editor.can(command);

export function createBuiltInItems() {
  const items = {
    undo: { label: 'Undo', icon: 'undo', group: 'history', command: 'undo', shortcut: 'Mod-z', isEnabled: can('undo') },
    redo: { label: 'Redo', icon: 'redo', group: 'history', command: 'redo', shortcut: 'Mod-Shift-z', isEnabled: can('redo') },

    headingSelector: {
      label: 'Text style',
      group: 'block',
      className: 'maxi-btn-wide',
      render(button, editor) {
        const current = currentBlockType(editor.state);
        const block = BLOCK_TYPES.find(b => b.id === current) || BLOCK_TYPES[0];
        button.querySelector('.maxi-btn-label').textContent = block.label;
        button.querySelector('.maxi-btn-lead').innerHTML = icon(block.icon);
      },
      menu(editor) {
        const current = currentBlockType(editor.state);
        const levels = editor.config.headingLevels || [1, 2, 3, 4, 5, 6];
        return BLOCK_TYPES
          .filter(b => !/^h\d$/.test(b.id) || levels.includes(Number(b.id[1])))
          .map(b => ({
            label: b.label,
            icon: b.icon,
            className: `maxi-block-option ${b.className}`,
            kbd: formatShortcut(b.shortcut),
            checked: current === b.id,
            run: () => editor.executeCommand('formatBlock', b.id)
          }));
      }
    },

    fontSelector: {
      label: 'Font',
      group: 'block',
      className: 'maxi-btn-wide',
      render(button, editor) {
        const attrs = getMarkAttrs(editor.state, editor.schema.marks.fontFamily);
        const font = attrs && editor.config.fonts.find(f => f.value === attrs.family);
        button.querySelector('.maxi-btn-label').textContent = font ? font.label : (attrs ? attrs.family.split(',')[0].replace(/['"]/g, '') : 'Default font');
        button.querySelector('.maxi-btn-lead').innerHTML = icon('type');
      },
      menu(editor) {
        const attrs = getMarkAttrs(editor.state, editor.schema.marks.fontFamily);
        const current = attrs ? attrs.family : '';
        return [{ label: 'Default font', value: '' }, ...editor.config.fonts].map(f => ({
          label: f.label,
          preview: f.value ? `font-family: ${f.value}` : '',
          checked: current === f.value,
          run: () => editor.executeCommand('fontName', f.value)
        }));
      }
    },

    bold: { label: 'Bold', icon: 'bold', group: 'inline', command: 'bold', shortcut: 'Mod-b', isActive: mark('bold') },
    italic: { label: 'Italic', icon: 'italic', group: 'inline', command: 'italic', shortcut: 'Mod-i', isActive: mark('italic') },
    underline: { label: 'Underline', icon: 'underline', group: 'inline', command: 'underline', shortcut: 'Mod-u', isActive: mark('underline') },
    strikethrough: { label: 'Strikethrough', icon: 'strike', group: 'inline', command: 'strikethrough', shortcut: 'Mod-Shift-x', isActive: mark('strike') },
    code: { label: 'Inline code', icon: 'code', group: 'inline', command: 'code', shortcut: 'Mod-e', isActive: mark('code') },
    clearFormatting: { label: 'Clear formatting', icon: 'eraser', group: 'inline', command: 'clearFormatting', isEnabled: (editor) => !editor.state.selection.empty },

    align: {
      label: 'Alignment',
      group: 'align',
      render(button, editor) {
        const current = ALIGNMENTS.find(a => a.id === currentAlign(editor.state)) || ALIGNMENTS[0];
        button.querySelector('.maxi-btn-lead').innerHTML = icon(current.icon);
      },
      menu(editor) {
        const current = currentAlign(editor.state);
        return ALIGNMENTS.map(a => ({
          label: a.label,
          icon: a.icon,
          kbd: formatShortcut(a.shortcut),
          checked: current === a.id,
          run: () => editor.executeCommand(a.command)
        }));
      }
    },

    insertUnorderedList: { label: 'Bulleted list', icon: 'bulletList', group: 'list', command: 'insertUnorderedList', shortcut: 'Mod-Shift-8', isActive: (e) => isInList(e.state, e.schema.nodes.bullet_list) },
    insertOrderedList: { label: 'Numbered list', icon: 'orderedList', group: 'list', command: 'insertOrderedList', shortcut: 'Mod-Shift-7', isActive: (e) => isInList(e.state, e.schema.nodes.ordered_list) },
    taskList: { label: 'Task list', icon: 'checkList', group: 'list', command: 'insertTaskList', shortcut: 'Mod-Shift-9', isActive: (e) => isInList(e.state, e.schema.nodes.task_list) },
    outdent: { label: 'Decrease indent', icon: 'outdent', group: 'list', command: 'outdent', shortcut: 'Mod-[', isEnabled: can('outdent') },
    indent: { label: 'Increase indent', icon: 'indent', group: 'list', command: 'indent', shortcut: 'Mod-]', isEnabled: can('indent') },

    blockquote: { label: 'Quote', icon: 'quote', group: 'blocks', command: 'blockquote', shortcut: 'Mod-Shift-b', isActive: (e) => currentBlockType(e.state) === 'blockquote' },
    codeBlock: { label: 'Code block', icon: 'codeBlock', group: 'blocks', command: 'codeBlock', shortcut: 'Mod-Alt-c', isActive: (e) => currentBlockType(e.state) === 'pre' },
    horizontalRule: { label: 'Divider', icon: 'divider', group: 'blocks', command: 'insertHorizontalRule' },

    fullscreen: {
      label: 'Full screen',
      icon: 'maximize',
      group: 'view',
      command: 'fullscreen',
      alwaysEnabled: true,
      isActive: (editor) => editor.isFullscreen,
      render(button, editor) {
        const on = editor.isFullscreen;
        button.querySelector('.maxi-btn-lead').innerHTML = icon(on ? 'minimize' : 'maximize');
        const label = on ? 'Exit full screen (Esc)' : 'Full screen';
        button.setAttribute('aria-label', label);
        button.dataset.tip = label;
      }
    }
  };

  ALIGNMENTS.forEach(a => {
    items[a.command] = {
      label: a.label,
      icon: a.icon,
      group: 'align',
      command: a.command,
      shortcut: a.shortcut,
      isActive: (editor) => currentAlign(editor.state) === a.id
    };
  });

  return items;
}

/** v2 / alternative names that map to a built-in or plugin item */
export const ITEM_ALIASES = {
  heading: 'headingSelector',
  blockType: 'headingSelector',
  font: 'fontSelector',
  strike: 'strikethrough',
  bulletList: 'insertUnorderedList',
  checklist: 'taskList',
  todo: 'taskList',
  orderedList: 'insertOrderedList',
  quote: 'blockquote',
  divider: 'horizontalRule',
  hr: 'horizontalRule',
  link: 'insertLink',
  unlink: 'removeLink',
  table: 'insertTable',
  image: 'insertImage',
  color: 'textColor'
};

/** Escaped label + optional shortcut for tooltips */
export function tooltip(def) {
  const shortcut = formatShortcut(def.shortcut);
  return shortcut ? `${def.label} (${shortcut})` : def.label;
}

export { escapeHTML };
