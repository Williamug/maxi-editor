/**
 * Colour picker popover
 *
 * Tabs for text colour and highlight (whichever modes are enabled), a swatch
 * grid, recent colours and a custom colour input.
 */

import { Popover } from './Popover.js';
import { escapeHTML } from '../core/Sanitizer.js';
import { safeColor } from '../core/schema.js';

export const TEXT_COLORS = [
  '#6b7280', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb',
  '#7c3aed', '#db2777', '#92400e', '#0f766e', '#1e40af', '#6d28d9', '#be185d', '#18181b'
];

export const HIGHLIGHT_COLORS = [
  '#fef08a', '#fde68a', '#fed7aa', '#fecaca', '#fbcfe8', '#e9d5ff', '#c7d2fe',
  '#bfdbfe', '#a5f3fc', '#bbf7d0', '#d9f99d', '#e5e7eb', '#fecdd3', '#ddd6fe', '#99f6e4'
];

const MODE_LABELS = { text: 'Text', highlight: 'Highlight' };

export class ColorPicker {
  /**
   * @param {MaxiEditor} editor
   * @param {{onSelect: (mode: string, color: string|null) => void}} options
   */
  constructor(editor, { onSelect } = {}) {
    this.editor = editor;
    this.onSelect = onSelect || (() => {});
    this.modes = new Set();
    this.mode = 'text';
    this.recent = [];
    this.popover = new Popover(editor, { className: 'maxi-colors', label: 'Colours' });

    const el = this.popover.element;
    el.addEventListener('click', (e) => {
      const tab = e.target.closest('[data-mode]');
      if (tab) {
        this.mode = tab.dataset.mode;
        this.render();
        const active = el.querySelector(`[data-mode="${this.mode}"]`);
        if (active) active.focus();
        return;
      }
      const swatch = e.target.closest('[data-color]');
      if (swatch) this.select(swatch.dataset.color || null);
      if (e.target.closest('.maxi-color-apply')) {
        this.select(el.querySelector('.maxi-color-input').value);
      }
    });
    el.addEventListener('keydown', (e) => this._onKeyDown(e));
  }

  get isOpen() { return this.popover.isOpen; }

  /** Enables a mode ('text' or 'highlight') */
  addMode(mode) {
    // Keep a stable tab order whatever order the plugins load in
    const order = ['text', 'highlight'];
    this.modes = new Set([...this.modes, mode].sort((x, y) => order.indexOf(x) - order.indexOf(y)));
  }

  palette(mode) {
    const custom = this.editor.config.colorPalette;
    if (Array.isArray(custom) && custom.length) return custom.map(safeColor).filter(Boolean);
    return mode === 'highlight' ? HIGHLIGHT_COLORS : TEXT_COLORS;
  }

  /**
   * @param {HTMLElement} anchor
   * @param {string} [mode]
   */
  open(anchor, mode) {
    if (mode && this.modes.has(mode)) this.mode = mode;
    if (!this.modes.has(this.mode)) this.mode = [...this.modes][0] || 'text';
    this.render();
    this.popover.show(anchor);
    const first = this.popover.element.querySelector('.maxi-swatch');
    if (first) first.focus({ preventScroll: true });
  }

  close(options) { this.popover.hide(options); }

  toggle(anchor, mode) {
    if (this.isOpen && this.popover.anchor === anchor && (!mode || mode === this.mode)) this.close();
    else this.open(anchor, mode);
  }

  render() {
    const swatch = (color) => color
      ? `<button type="button" class="maxi-swatch" data-color="${escapeHTML(color)}" style="background:${escapeHTML(color)}" aria-label="${escapeHTML(color)}" title="${escapeHTML(color)}"></button>`
      : `<button type="button" class="maxi-swatch is-none" data-color="" aria-label="${this.mode === 'text' ? 'Default colour' : 'No highlight'}" title="${this.mode === 'text' ? 'Default colour' : 'No highlight'}"></button>`;

    const tabs = this.modes.size > 1
      ? `<div class="maxi-tabs" role="tablist">${[...this.modes].map(m =>
        `<button type="button" role="tab" data-mode="${m}" aria-selected="${m === this.mode}" tabindex="${m === this.mode ? 0 : -1}">${MODE_LABELS[m] || m}</button>`).join('')}</div>`
      : `<div class="maxi-colors-title">${MODE_LABELS[this.mode] || 'Colour'}</div>`;

    const recent = this.recent.length
      ? `<div class="maxi-colors-sub">Recent</div><div class="maxi-swatches">${this.recent.map(swatch).join('')}</div>`
      : '';

    this.popover.element.innerHTML = `
      ${tabs}
      <div class="maxi-swatches" role="group" aria-label="${MODE_LABELS[this.mode]} colours">${[null, ...this.palette(this.mode)].map(swatch).join('')}</div>
      ${recent}
      <div class="maxi-colors-custom">
        <label>Custom <input type="color" class="maxi-color-input" value="${this.mode === 'highlight' ? '#fef08a' : '#2563eb'}"></label>
        <button type="button" class="maxi-btn-primary maxi-btn-small maxi-color-apply">Apply</button>
      </div>`;
  }

  select(color) {
    const value = color ? safeColor(color) : null;
    if (color && !value) return;
    if (value && !this.recent.includes(value)) {
      this.recent.unshift(value);
      this.recent.length = Math.min(this.recent.length, 8);
    }
    this.close();
    this.onSelect(this.mode, value);
  }

  _onKeyDown(e) {
    const swatches = [...this.popover.element.querySelectorAll('.maxi-swatch')];
    const index = swatches.indexOf(document.activeElement);
    if (index < 0) return;
    const perRow = 8;
    const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: perRow, ArrowUp: -perRow };
    if (moves[e.key] === undefined) return;
    e.preventDefault();
    const next = swatches[Math.max(0, Math.min(swatches.length - 1, index + moves[e.key]))];
    if (next) next.focus();
  }

  destroy() {
    this.popover.destroy();
  }
}

export default ColorPicker;
