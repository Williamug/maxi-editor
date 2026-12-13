/**
 * Floating formatting toolbar ("bubble menu")
 *
 * Appears above a text selection with the most used formatting buttons.
 * Items come from the same registry as the main toolbar, so plugin items
 * (link, colours) work here too.
 */

import { Plugin, PluginKey, TextSelection } from 'prosemirror-state';
import { Toolbar } from './Toolbar.js';
import { ITEM_ALIASES } from './toolbarItems.js';
import { placeFloating } from './Popover.js';

export const bubbleMenuKey = new PluginKey('maxiBubbleMenu');

export const DEFAULT_BUBBLE_ITEMS = [
  'bold', 'italic', 'underline', 'strikethrough', 'code', '|', 'insertLink', 'textColor', 'highlight'
];

export class BubbleMenu {
  /**
   * @param {MaxiEditor} editor
   * @param {string[]} names - Items to show; unavailable ones are skipped
   */
  constructor(editor, names = DEFAULT_BUBBLE_ITEMS) {
    this.editor = editor;
    const available = names.filter(name => name === '|' ||
      editor.toolbarItems.has(name) || editor.toolbarItems.has(ITEM_ALIASES[name]));
    // Drop separators that end up leading, trailing or doubled
    const cleaned = available.filter((name, i, list) => name !== '|' || (i > 0 && i < list.length - 1 && list[i - 1] !== '|'));

    this.toolbar = new Toolbar(editor, cleaned, { className: 'maxi-bubble-bar', label: 'Text formatting', overflow: false });
    this.element = document.createElement('div');
    this.element.className = 'maxi-float maxi-bubble';
    this.element.hidden = true;
    this.element.appendChild(this.toolbar.create());
    this.element.addEventListener('mousedown', (e) => e.preventDefault());
    // A button may open another popover (link editor): re-check visibility
    this.element.addEventListener('click', () => this.schedule());
    document.body.appendChild(this.element);

    this._pointerDown = false;
    this._frame = null;
    this._onPointerUp = () => {
      if (!this._pointerDown) return;
      this._pointerDown = false;
      this.schedule();
    };
    this._onScroll = () => { if (this.isOpen) this.schedule(); };
    document.addEventListener('mouseup', this._onPointerUp);
    window.addEventListener('scroll', this._onScroll, { capture: true, passive: true });
    window.addEventListener('resize', this._onScroll);
  }

  get isOpen() { return !this.element.hidden; }

  /** ProseMirror plugin that keeps the menu in sync with the selection */
  plugin() {
    return new Plugin({
      key: bubbleMenuKey,
      view: () => ({
        update: () => {
          if (this.isOpen) this.toolbar.update(); // button states right away; position next frame
          this.schedule();
        },
        destroy: () => this.hide()
      }),
      props: {
        handleDOMEvents: {
          mousedown: () => {
            this._pointerDown = true;
            this.hide();
            return false;
          },
          blur: (view, event) => {
            // Moving into the menu itself or one of its popovers keeps it
            const next = event.relatedTarget;
            if (!next || !next.closest || !next.closest('.maxi-float')) this.hide();
            return false;
          },
          focus: () => {
            this.schedule();
            return false;
          }
        },
        handleKeyDown: (view, event) => {
          if (event.key === 'Escape' && this.isOpen) {
            // Stay hidden until the selection changes, even if an update is already queued
            const { from, to } = view.state.selection;
            this._dismissed = { doc: view.state.doc, from, to };
            this.hide();
            return true;
          }
          return false;
        }
      }
    });
  }

  schedule() {
    if (this._frame) return;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 0);
    this._frame = raf(() => {
      this._frame = null;
      this.update();
    });
  }

  _shouldShow() {
    const { editor } = this;
    if (!editor.view || editor.isReadOnly() || this._pointerDown) return false;
    const { selection } = editor.state;
    if (this._dismissed) {
      const d = this._dismissed;
      if (d.doc === editor.state.doc && d.from === selection.from && d.to === selection.to) return false;
      this._dismissed = null;
    }
    if (!(selection instanceof TextSelection) || selection.empty) return false;
    if (selection.$from.parent.type.spec.code) return false; // no formatting in code blocks
    if (!editor.state.doc.textBetween(selection.from, selection.to).trim()) return false;
    const active = document.activeElement;
    const focusInEditor = editor.hasFocus() || this.element.contains(active) ||
      [...editor.popovers.open].some(p => p.element.contains(active));
    if (!focusInEditor) return false;
    // Another popover is open (e.g. the link editor): step aside,
    // unless it belongs to one of our buttons (e.g. the colour picker)
    for (const popover of editor.popovers.open) {
      if (!popover.anchor || !this.element.contains(popover.anchor)) return false;
    }
    return true;
  }

  update() {
    if (!this._shouldShow()) {
      this.hide();
      return;
    }
    const rect = this._selectionRect();
    const content = this.editor.contentWrap.getBoundingClientRect();
    // Hide when the selection has scrolled out of the editor
    if (rect.bottom < content.top || rect.top > content.bottom) {
      this.hide();
      return;
    }
    this.editor.applyThemeTo(this.element);
    this.toolbar.update();
    this.element.hidden = false;
    // Don't cover the main toolbar: go below the selection when there is no room above
    const toolbar = this.editor.toolbar && this.editor.toolbar.element;
    const minTop = toolbar && toolbar.isConnected ? toolbar.getBoundingClientRect().bottom + 4 : 8;
    placeFloating(this.element, rect, { placement: 'top', align: 'center', gap: 8, minTop });
  }

  _selectionRect() {
    const { view, state } = this.editor;
    const { from, to } = state.selection;
    const start = view.coordsAtPos(from);
    const end = view.coordsAtPos(to, -1);
    // Multi-line selections: centre over the first line
    const sameLine = Math.abs(start.top - end.top) < 4;
    const left = sameLine ? Math.min(start.left, end.left) : start.left;
    const right = sameLine ? Math.max(start.right, end.right) : Math.max(start.left + 1, view.dom.getBoundingClientRect().right - 40);
    return { left, right, top: start.top, bottom: sameLine ? end.bottom : start.bottom, width: right - left, height: start.bottom - start.top };
  }

  hide() {
    this.element.hidden = true;
  }

  destroy() {
    document.removeEventListener('mouseup', this._onPointerUp);
    window.removeEventListener('scroll', this._onScroll, { capture: true });
    window.removeEventListener('resize', this._onScroll);
    this.toolbar.destroy();
    this.element.remove();
  }
}
