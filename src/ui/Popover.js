/**
 * Floating UI: popovers and menus
 *
 * Popovers are appended to <body> (so host-page overflow never clips them)
 * and carry the editor's theme so CSS variables still apply.
 */

import { icon } from './icons.js';
import { escapeHTML } from '../core/Sanitizer.js';

/**
 * Positions `el` next to `rect`, flipping and clamping to stay on screen.
 * @param {HTMLElement} el
 * @param {DOMRect|{left:number,top:number,right:number,bottom:number,width:number,height:number}} rect
 * @param {{placement?: 'top'|'bottom', align?: 'start'|'center'|'end', gap?: number, minTop?: number}} options
 */
export function placeFloating(el, rect, { placement = 'bottom', align = 'start', gap = 6, minTop = 8 } = {}) {
  el.style.left = '0px';
  el.style.top = '0px';
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  const vw = document.documentElement.clientWidth || window.innerWidth;
  const vh = window.innerHeight;
  let left = rect.left;
  if (align === 'center') left = rect.left + rect.width / 2 - w / 2;
  if (align === 'end') left = rect.right - w;
  let top = placement === 'top' ? rect.top - h - gap : rect.bottom + gap;
  // `minTop` keeps a top-placed element from covering something above (e.g. a sticky toolbar)
  if (placement === 'top' && top < Math.max(8, minTop)) top = rect.bottom + gap;
  if (placement === 'bottom' && top + h > vh - 8 && rect.top - h - gap >= 8) top = rect.top - h - gap;
  left = Math.min(Math.max(8, left), Math.max(8, vw - w - 8));
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(Math.max(8, top))}px`;
}

/**
 * Tracks the open popovers of one editor and closes them on outside
 * clicks, Escape, scrolling and resizing.
 */
export class PopoverManager {
  constructor(editor) {
    this.editor = editor;
    this.open = new Set();
    this.all = new Set();

    this._onMouseDown = (e) => {
      if (!this.open.size) return;
      const target = e.target;
      for (const p of this.open) {
        if (p.element.contains(target) || (p.anchor && p.anchor.contains(target))) return;
      }
      this.closeAll();
    };
    this._onKeyDown = (e) => {
      if (e.key === 'Escape' && this.open.size) {
        const last = [...this.open].pop();
        e.preventDefault();
        e.stopPropagation();
        last.hide({ restoreFocus: true });
      }
    };
    this._onViewportChange = () => this.closeAll();

    document.addEventListener('mousedown', this._onMouseDown, true);
    document.addEventListener('keydown', this._onKeyDown, true);
    window.addEventListener('resize', this._onViewportChange);
    window.addEventListener('scroll', this._onViewportChange, { passive: true });
  }

  register(popover) { this.all.add(popover); }

  closeAll(except = null) {
    [...this.open].forEach(p => { if (p !== except) p.hide(); });
  }

  destroy() {
    this.closeAll();
    this.all.forEach(p => p.destroy());
    this.all.clear();
    document.removeEventListener('mousedown', this._onMouseDown, true);
    document.removeEventListener('keydown', this._onKeyDown, true);
    window.removeEventListener('resize', this._onViewportChange);
    window.removeEventListener('scroll', this._onViewportChange);
  }
}

export class Popover {
  /**
   * @param {MaxiEditor} editor
   * @param {{className?: string, role?: string, label?: string}} options
   */
  constructor(editor, { className = '', role = 'dialog', label = '' } = {}) {
    this.editor = editor;
    this.anchor = null;
    this.onHide = null;
    this.element = document.createElement('div');
    this.element.className = `maxi-float ${className}`;
    this.element.hidden = true;
    this.element.setAttribute('role', role);
    if (label) this.element.setAttribute('aria-label', label);

    // Clicking inside a popover must not steal the editor selection,
    // except for form fields that need focus.
    this.element.addEventListener('mousedown', (e) => {
      if (!e.target.closest('input, textarea, select, label')) e.preventDefault();
    });

    document.body.appendChild(this.element);
    editor.popovers.register(this);
  }

  get isOpen() { return !this.element.hidden; }

  /**
   * @param {HTMLElement|DOMRect} target - Anchor element or rectangle
   * @param {Object} [options] - Placement options for placeFloating
   */
  show(target, options = {}) {
    const manager = this.editor.popovers;
    manager.closeAll(this);
    this.editor.applyThemeTo(this.element);
    this.anchor = target instanceof Element ? target : null;
    if (this.anchor) this.anchor.setAttribute('aria-expanded', 'true');
    this.element.hidden = false;
    const rect = this.anchor ? this.anchor.getBoundingClientRect() : target;
    placeFloating(this.element, rect, options);
    manager.open.add(this);
  }

  reposition(target, options = {}) {
    if (!this.isOpen) return;
    const rect = target instanceof Element ? target.getBoundingClientRect() : target;
    placeFloating(this.element, rect, options);
  }

  hide({ restoreFocus = false } = {}) {
    if (!this.isOpen) return;
    this.element.hidden = true;
    this.editor.popovers.open.delete(this);
    const anchor = this.anchor;
    if (anchor) anchor.setAttribute('aria-expanded', 'false');
    this.anchor = null;
    if (this.onHide) this.onHide();
    if (restoreFocus) {
      if (anchor && anchor.isConnected) anchor.focus();
      else this.editor.focus();
    }
  }

  destroy() {
    this.hide();
    this.element.remove();
  }
}

/**
 * Accessible dropdown menu (menu-button pattern)
 *
 * Items: { label, icon?, hint?, kbd?, checked?, disabled?, run, className?, preview? }
 * plus { type: 'label', label } and { type: 'separator' }.
 */
let menuCount = 0;

export class Menu {
  constructor(editor, { label = 'Menu', className = '' } = {}) {
    this.editor = editor;
    this.popover = new Popover(editor, { className: `maxi-menu ${className}`, role: 'menu', label });
    this.items = [];
    this.index = 0;
    this.id = `maxi-menu-${++menuCount}`;
    /** @type {((item: object, index: number, element: HTMLElement) => void)|null} */
    this.onHighlight = null;

    const el = this.popover.element;
    el.id = this.id;
    el.addEventListener('click', (e) => {
      const button = e.target.closest('.maxi-menu-item');
      if (button && !button.disabled) this._run(Number(button.dataset.index));
    });
    el.addEventListener('mousemove', (e) => {
      const button = e.target.closest('.maxi-menu-item');
      if (button && Number(button.dataset.index) !== this.index) this._highlight(Number(button.dataset.index), false);
    });
    el.addEventListener('keydown', (e) => this.handleKey(e));
  }

  get isOpen() { return this.popover.isOpen; }
  get element() { return this.popover.element; }

  /**
   * @param {HTMLElement|DOMRect} target
   * @param {Array} items
   * @param {{focus?: boolean, placement?: string, align?: string}} options
   */
  open(target, items, { focus = true, ...placement } = {}) {
    this.setItems(items);
    this.popover.show(target, placement);
    const checked = this.items.findIndex(i => i.checked);
    this._highlight(checked >= 0 ? checked : 0, focus);
  }

  setItems(items) {
    this.items = items.filter(i => i.type !== 'label' && i.type !== 'separator');
    const html = items.map((item) => {
      if (item.type === 'label') return `<div class="maxi-menu-label" role="presentation">${escapeHTML(item.label)}</div>`;
      if (item.type === 'separator') return '<div class="maxi-menu-sep" role="separator"></div>';
      const index = this.items.indexOf(item);
      const role = item.checked !== undefined ? `menuitemradio" aria-checked="${!!item.checked}` : 'menuitem';
      const leading = item.rich
        ? `<span class="maxi-menu-icon-box">${icon(item.icon)}</span><span class="maxi-menu-meta"><span class="maxi-menu-text">${escapeHTML(item.label)}</span><small>${escapeHTML(item.hint || '')}</small></span>`
        : `${item.icon ? icon(item.icon) : ''}<span class="maxi-menu-text"${item.preview ? ` style="${escapeHTML(item.preview)}"` : ''}>${escapeHTML(item.label)}</span>`;
      return `<button type="button" id="${this.id}-${index}" class="maxi-menu-item ${escapeHTML(item.className || '')}" role="${role}" data-index="${index}" tabindex="-1"${item.disabled ? ' disabled' : ''}>
        ${leading}
        ${item.kbd ? `<span class="maxi-menu-kbd">${escapeHTML(item.kbd)}</span>` : ''}
        ${item.checked !== undefined ? icon('check', 'maxi-menu-check') : ''}
      </button>`;
    }).join('');
    this.popover.element.innerHTML = html || '<div class="maxi-menu-empty">No results</div>';
  }

  close(options) { this.popover.hide(options); }

  /**
   * Keyboard handling. Returns true when the key was used.
   * Exposed so a menu driven from the editor (e.g. slash commands) can forward keys.
   */
  handleKey(e) {
    if (!this.isOpen) return false;
    const n = this.items.length;
    if (!n) return false;
    if (e.key === 'ArrowDown') { this._highlight((this.index + 1) % n, this._hasFocus()); }
    else if (e.key === 'ArrowUp') { this._highlight((this.index - 1 + n) % n, this._hasFocus()); }
    else if (e.key === 'Home') { this._highlight(0, this._hasFocus()); }
    else if (e.key === 'End') { this._highlight(n - 1, this._hasFocus()); }
    else if (e.key === 'Enter' || e.key === ' ') { if (e.key === ' ' && !this._hasFocus()) return false; this._run(this.index); }
    else if (e.key === 'Tab') { this.close(); return false; }
    else return false;
    e.preventDefault();
    return true;
  }

  _hasFocus() { return this.popover.element.contains(document.activeElement); }

  _highlight(i, focus) {
    this.index = Math.max(0, Math.min(i, this.items.length - 1));
    const buttons = this.popover.element.querySelectorAll('.maxi-menu-item');
    buttons.forEach((b, idx) => b.classList.toggle('is-active', idx === this.index));
    const active = buttons[this.index];
    if (!active) return;
    if (focus) active.focus({ preventScroll: true });
    if (active.scrollIntoView) active.scrollIntoView({ block: 'nearest' });
    if (this.onHighlight) this.onHighlight(this.items[this.index], this.index, active);
  }

  _run(i) {
    const item = this.items[i];
    if (!item || item.disabled) return;
    if (!item.keepOpen) this.close();
    item.run();
  }

  destroy() { this.popover.destroy(); }
}
