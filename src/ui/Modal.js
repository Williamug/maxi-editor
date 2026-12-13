/**
 * Modal dialog
 *
 * Accessible dialog: role="dialog", aria-modal, labelled by its title,
 * focus trapped inside while open, Escape to cancel, and focus returned to
 * the previously focused element on close.
 *
 * Note: `title` and button `text` are plain text and escaped. `content` is
 * trusted HTML supplied by the caller; escape any user-provided values with
 * `escapeHTML` before interpolating them into it.
 */

import { escapeHTML } from '../core/Sanitizer.js';

let modalCount = 0;

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export class Modal {
  /**
   * @param {Object} options
   * @param {string} [options.title]
   * @param {string} [options.content] - Trusted HTML
   * @param {Array<{text: string, className?: string, primary?: boolean, onClick?: Function}>} [options.buttons]
   * @param {Function} [options.onConfirm] - Called with the selection saved when the modal opened
   * @param {Function} [options.onCancel]
   * @param {MaxiEditor} [options.editor] - Applies the editor theme
   */
  constructor(options = {}) {
    this.title = options.title || '';
    this.content = options.content || '';
    this.buttons = options.buttons || null;
    this.onConfirm = options.onConfirm || null;
    this.onCancel = options.onCancel || null;
    this.editor = options.editor || null;
    this.element = null;
    this._savedRange = null;
    this._previousFocus = null;
    this._id = `maxi-modal-${++modalCount}`;
  }

  show() {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) this._savedRange = selection.getRangeAt(0);
    this._previousFocus = document.activeElement;

    const buttons = this.buttons && this.buttons.length
      ? this.buttons
      : [
        { text: 'Cancel', className: 'maxi-btn-secondary maxi-modal-cancel', onClick: () => this._handleCancel() },
        { text: 'OK', className: 'maxi-btn-primary maxi-modal-confirm', primary: true, onClick: () => this._handleConfirm() }
      ];

    this.element = document.createElement('div');
    this.element.className = 'maxi-modal maxi-root';
    this.element.innerHTML = `
      <div class="maxi-modal-overlay"></div>
      <div class="maxi-modal-content" role="dialog" aria-modal="true" ${this.title ? `aria-labelledby="${this._id}-title"` : 'aria-label="Dialog"'}>
        ${this.title ? `<h2 class="maxi-modal-title" id="${this._id}-title">${escapeHTML(this.title)}</h2>` : ''}
        <div class="maxi-modal-body">${this.content}</div>
        <div class="maxi-modal-footer">
          ${buttons.map((btn, index) => `<button type="button" class="${escapeHTML(btn.className || (btn.primary ? 'maxi-btn-primary' : 'maxi-btn-secondary'))}" data-btn-index="${index}">${escapeHTML(btn.text)}</button>`).join('')}
        </div>
      </div>`;

    if (this.editor) this.editor.applyThemeTo(this.element);
    document.body.appendChild(this.element);

    buttons.forEach((btn, index) => {
      const button = this.element.querySelector(`[data-btn-index="${index}"]`);
      if (button && btn.onClick) button.addEventListener('click', () => btn.onClick(this));
    });

    this.element.querySelector('.maxi-modal-overlay').addEventListener('click', () => this._handleCancel());

    this._keyHandler = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        this._handleCancel();
      } else if (e.key === 'Tab') {
        this._trapFocus(e);
      } else if (e.key === 'Enter' && e.target.matches('input:not([type="checkbox"]):not([type="file"])')) {
        const primary = buttons.findIndex(b => b.primary);
        if (primary >= 0) {
          e.preventDefault();
          this.element.querySelector(`[data-btn-index="${primary}"]`).click();
        }
      }
    };
    this.element.addEventListener('keydown', this._keyHandler);

    const first = this.element.querySelector('.maxi-modal-body input, .maxi-modal-body textarea, .maxi-modal-body select') ||
      this.element.querySelector('.maxi-modal-footer button');
    if (first) first.focus();
  }

  _trapFocus(e) {
    const focusable = [...this.element.querySelectorAll(FOCUSABLE)];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  _handleConfirm() {
    if (this.onConfirm && this.onConfirm(this._savedRange) === false) return; // false keeps it open
    this.close();
  }

  _handleCancel() {
    if (this.onCancel) this.onCancel();
    this.close();
  }

  close() {
    if (!this.element) return;
    this.element.remove();
    this.element = null;
    if (this._previousFocus && this._previousFocus.isConnected && typeof this._previousFocus.focus === 'function') {
      this._previousFocus.focus();
    }
  }

  /** @param {string} selector */
  getInputValue(selector) {
    if (!this.element) return '';
    const input = this.element.querySelector(selector);
    return input ? input.value : '';
  }

  /** @param {string} selector */
  query(selector) {
    return this.element ? this.element.querySelector(selector) : null;
  }
}

export default Modal;
