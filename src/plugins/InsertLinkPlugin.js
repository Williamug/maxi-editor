/**
 * Insert Link Plugin
 *
 * Toolbar item 'insertLink' and shortcut Mod-K open an inline popover to add
 * or edit a link. Placing the cursor in a link shows a preview with open,
 * edit and remove actions.
 *
 * Commands:
 *   insertLink            – opens the popover
 *   insertLink, 'https://…' or { href, title, target, text } – sets the link directly
 */

import { Plugin, PluginKey, TextSelection } from 'prosemirror-state';
import { Popover } from '../ui/Popover.js';
import { icon } from '../ui/icons.js';
import { escapeHTML, isSafeURL } from '../core/Sanitizer.js';
import { isMarkActive, getMarkAttrs, linkRange } from '../core/commands.js';
import { selectionRect } from './shared.js';
import { inputRules, InputRule } from 'prosemirror-inputrules';

const previewKey = new PluginKey('maxiLinkPreview');

/**
 * Turns "example.com" into "https://example.com" and "a@b.co" into "mailto:a@b.co"
 * @param {string} url
 * @returns {string}
 */
export function normalizeURL(url) {
  const value = String(url || '').trim();
  if (!value) return '';
  if (/^[^\s@/]+@[^\s@/]+\.[a-z]{2,}$/i.test(value)) return `mailto:${value}`;
  if (/^(www\.)?[\w-]+(\.[\w-]+)+(:\d+)?([/?#].*)?$/i.test(value) && !/^[a-z][a-z0-9+.-]*:/i.test(value)) return `https://${value}`;
  return value;
}

const URL_ONLY = /^(?:https?:\/\/|mailto:|www\.)\S+$/i;

/** Trailing punctuation is usually not part of a typed URL ("see example.com.") */
function trimURL(url) {
  return url.replace(/[.,;:!?'"]+$/, '').replace(/\)+$/, (m) => (url.includes('(') ? m : ''));
}

/**
 * Typing a space after a URL links it
 * @param {MarkType} linkType
 */
export function autolinkRule(linkType) {
  return new InputRule(/(?:^|\s)((?:https?:\/\/|www\.)[^\s]+)\s$/i, (state, match, start, end) => {
    const url = trimURL(match[1]);
    const href = normalizeURL(url);
    if (!url || !isSafeURL(href)) return null;
    const lead = match[0].length - match[1].length - 1;
    const from = start + lead;
    const to = from + url.length;
    const $from = state.doc.resolve(from);
    if (!$from.parent.type.allowsMarkType(linkType) || state.doc.rangeHasMark(from, to, linkType)) return null;
    return state.tr.addMark(from, to, linkType.create({ href })).insertText(match[0].slice(-1), end);
  }, { inCodeMark: false });
}

class LinkEditor {
  constructor(editor) {
    this.editor = editor;
    this.popover = new Popover(editor, { className: 'maxi-link-editor', label: 'Link' });
    this.preview = new Popover(editor, { className: 'maxi-link-preview', label: 'Link' });
    this.range = null;

    this.popover.element.addEventListener('submit', (e) => {
      e.preventDefault();
      this.apply();
    });
    this.popover.element.addEventListener('click', (e) => {
      if (e.target.closest('[data-action="remove"]')) this.remove();
    });
    this.preview.element.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]');
      if (!action) return;
      const attrs = getMarkAttrs(editor.state, editor.schema.marks.link);
      this.preview.hide();
      if (action.dataset.action === 'open' && attrs) window.open(attrs.href, '_blank', 'noopener,noreferrer');
      if (action.dataset.action === 'edit') this.open();
      if (action.dataset.action === 'remove') this.remove();
    });
  }

  open() {
    const { editor } = this;
    if (editor.isReadOnly()) return;
    this.preview.hide();
    const state = editor.state;
    const existing = isMarkActive(state, state.schema.marks.link) ? getMarkAttrs(state, state.schema.marks.link) : null;
    this.range = linkRange(state) || { from: state.selection.from, to: state.selection.to };
    const hasText = this.range.from !== this.range.to;
    const text = hasText ? state.doc.textBetween(this.range.from, this.range.to, ' ') : '';

    this.popover.element.innerHTML = `
      <form class="maxi-link-form" novalidate>
        <div class="maxi-field">
          <input type="text" name="href" class="maxi-input" placeholder="Paste a link or type a URL…" aria-label="URL" autocomplete="off" spellcheck="false" value="${escapeHTML(existing ? existing.href : '')}">
          <button type="submit" class="maxi-btn-primary">${existing ? 'Update' : 'Add link'}</button>
        </div>
        ${hasText ? '' : `<input type="text" name="text" class="maxi-input" placeholder="Text to display (optional)" aria-label="Link text" value="${escapeHTML(text)}">`}
        <div class="maxi-link-options">
          <label class="maxi-check"><input type="checkbox" name="target"${existing && existing.target === '_blank' ? ' checked' : ''}> Open in new tab</label>
          ${existing ? `<button type="button" class="maxi-btn-text is-danger" data-action="remove">${icon('unlink')} Remove</button>` : ''}
        </div>
        <p class="maxi-field-error" role="alert" hidden></p>
      </form>`;

    this.popover.show(selectionRect(editor), { gap: 8 });
    const input = this.popover.element.querySelector('input[name="href"]');
    input.addEventListener('input', () => this._setError(''));
    setTimeout(() => { input.focus(); input.select(); }, 0);
  }

  apply() {
    const field = (name) => this.popover.element.querySelector(`[name="${name}"]`);
    const href = normalizeURL(field('href').value);
    if (!href) {
      this._setError('Enter a URL');
      return;
    }
    if (!isSafeURL(href)) {
      this._setError('Only web, email and phone links are allowed');
      return;
    }
    const { editor, range } = this;
    // Restore the selection the popover was opened for
    const state = editor.state;
    const max = state.doc.content.size;
    editor.view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, Math.min(range.from, max), Math.min(range.to, max))));
    editor.executeCommand('setLink', {
      href,
      target: field('target').checked ? '_blank' : null,
      text: field('text') ? field('text').value.trim() || null : null
    });
    this.popover.hide();
    // Collapse after the link so typing does not extend it
    const after = editor.state.selection.to;
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, after)));
    editor.focus();
  }

  remove() {
    const { editor } = this;
    this.popover.hide();
    editor.executeCommand('unsetLink');
    editor.notify('Link removed');
  }

  _setError(message) {
    const error = this.popover.element.querySelector('.maxi-field-error');
    const input = this.popover.element.querySelector('input[name="href"]');
    if (!error) return;
    error.textContent = message;
    error.hidden = !message;
    input.classList.toggle('is-invalid', !!message);
    input.setAttribute('aria-invalid', String(!!message));
    if (message) input.focus();
  }

  /** Shows the preview when the cursor rests in a link */
  updatePreview(view) {
    const { editor } = this;
    const state = view.state;
    const inLink = state.selection.empty && isMarkActive(state, state.schema.marks.link);
    if (!inLink || !view.hasFocus() || this.popover.isOpen || editor.isReadOnly()) {
      this.preview.hide();
      return;
    }
    const attrs = getMarkAttrs(state, state.schema.marks.link);
    const range = linkRange(state);
    this.preview.element.innerHTML = `
      ${icon('link')}
      <a class="maxi-link-url" href="${escapeHTML(attrs.href)}" target="_blank" rel="noopener noreferrer" title="${escapeHTML(attrs.href)}" tabindex="-1">${escapeHTML(attrs.href)}</a>
      <button type="button" class="maxi-btn" data-action="open" aria-label="Open link" data-tip="Open">${icon('external')}</button>
      <button type="button" class="maxi-btn" data-action="edit" aria-label="Edit link" data-tip="Edit">${icon('pencil')}</button>
      <button type="button" class="maxi-btn" data-action="remove" aria-label="Remove link" data-tip="Remove">${icon('unlink')}</button>`;
    let rect;
    try {
      const start = view.coordsAtPos(range.from);
      const end = view.coordsAtPos(range.to);
      rect = { left: start.left, right: end.right, top: Math.min(start.top, end.top), bottom: Math.max(start.bottom, end.bottom), width: end.right - start.left, height: start.bottom - start.top };
    } catch (e) {
      rect = selectionRect(editor);
    }
    if (this.preview.isOpen) this.preview.reposition(rect);
    else this.preview.show(rect, { gap: 6 });
  }

  destroy() {
    this.popover.destroy();
    this.preview.destroy();
  }
}

export class InsertLinkPlugin {
  static init(editor) {
    const linkEditor = new LinkEditor(editor);
    editor.on('destroy', () => linkEditor.destroy());

    editor.registerCommand('insertLink', (value) => {
      if (typeof value === 'string' || (value && value.href)) {
        const attrs = typeof value === 'string' ? { href: value } : value;
        return editor.executeCommand('setLink', { ...attrs, href: normalizeURL(attrs.href) });
      }
      linkEditor.open();
      return true;
    });

    editor.registerToolbarItem('insertLink', {
      label: 'Link',
      icon: 'link',
      group: 'link',
      shortcut: 'Mod-k',
      opensPopover: true,
      run: () => linkEditor.open(),
      isActive: (ed) => isMarkActive(ed.state, ed.schema.marks.link)
    });

    const linkType = editor.schema.marks.link;
    if (editor.config.autolink !== false) {
      editor.addProseMirrorPlugin(inputRules({ rules: [autolinkRule(linkType)] }));
    }

    editor.addProseMirrorPlugin(new Plugin({
      key: previewKey,
      view: () => ({
        update: (view) => linkEditor.updatePreview(view)
      }),
      props: {
        // Pasting a URL over selected text links it; pasting a bare URL inserts a link
        handlePaste(view, event) {
          if (!event.clipboardData || editor.isReadOnly()) return false;
          const text = event.clipboardData.getData('text/plain').trim();
          if (!URL_ONLY.test(text)) return false;
          const href = normalizeURL(text);
          if (!isSafeURL(href)) return false;
          const { state } = view;
          const { from, to, empty, $from } = state.selection;
          if ($from.parent.type.spec.code) return false;
          const mark = linkType.create({ href });
          if (empty) {
            view.dispatch(state.tr.replaceSelectionWith(state.schema.text(text, [mark]), false).scrollIntoView());
          } else {
            view.dispatch(state.tr.removeMark(from, to, linkType).addMark(from, to, mark));
          }
          return true;
        },
        handleDOMEvents: {
          blur: () => {
            // Delay so clicks on the preview buttons still register
            setTimeout(() => {
              if (!linkEditor.preview.element.contains(document.activeElement) && !editor.hasFocus()) linkEditor.preview.hide();
            }, 150);
            return false;
          }
        }
      }
    }));
  }
}

export default InsertLinkPlugin;
