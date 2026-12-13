/**
 * Toolbar
 *
 * Renders the configured items, keeps their state in sync with the editor,
 * supports roving-tabindex keyboard navigation, and moves items that do not
 * fit into a "More" menu.
 */

import { icon } from './icons.js';
import { Menu } from './Popover.js';
import { ITEM_ALIASES, tooltip } from './toolbarItems.js';
import { escapeHTML } from '../core/Sanitizer.js';

export class Toolbar {
  /**
   * @param {MaxiEditor} editor
   * @param {string[]} names - Toolbar config ('|' inserts a separator)
   * @param {{className?: string, label?: string, overflow?: boolean}} options
   */
  constructor(editor, names = [], { className = 'maxi-toolbar', label = 'Formatting', overflow = true } = {}) {
    this.editor = editor;
    this.names = names;
    this.options = { className, label, overflow };
    this.element = null;
    this.entries = [];          // { name, def, button } in display order
    this.buttons = new Map();   // name -> button (v2 compatibility)
    this.menu = null;
    this.moreButton = null;
    this._resizeObserver = null;
    this._overflowFrame = null;
  }

  /** Builds the toolbar DOM. Call after plugins have registered their items. */
  create() {
    const el = document.createElement('div');
    el.className = this.options.className;
    el.setAttribute('role', 'toolbar');
    el.setAttribute('aria-label', this.options.label);
    this.element = el;
    this.menu = new Menu(this.editor, { label: 'Options' });

    const explicitSeparators = this.names.includes('|');
    let lastGroup = null;
    let first = true;

    this.names.forEach((rawName) => {
      if (rawName === '|') {
        this._addSeparator();
        return;
      }
      const name = this.editor.toolbarItems.has(rawName) ? rawName : (ITEM_ALIASES[rawName] || rawName);
      let def = this.editor.toolbarItems.get(name);

      if (!def && this.editor.commandRegistry.has(rawName)) {
        // A command without a toolbar definition gets a plain text button
        def = { label: rawName, group: 'custom', command: rawName };
      }
      if (!def) {
        console.warn(`MaxiEditor: toolbar item "${rawName}" is not available. Did you add its plugin?`);
        return;
      }

      if (!explicitSeparators && !first && def.group !== lastGroup) this._addSeparator();
      lastGroup = def.group;
      first = false;

      const button = this._createButton(rawName, def);
      el.appendChild(button);
      this.entries.push({ name: rawName, def, button });
      this.buttons.set(rawName, button);
    });

    // "More" button for items that do not fit
    const more = document.createElement('button');
    more.type = 'button';
    more.className = 'maxi-btn maxi-more';
    more.hidden = true;
    more.tabIndex = -1;
    more.setAttribute('aria-label', 'More formatting options');
    more.setAttribute('aria-haspopup', 'menu');
    more.setAttribute('aria-expanded', 'false');
    more.dataset.tip = 'More';
    more.innerHTML = icon('more');
    more.addEventListener('click', () => this._openMoreMenu());
    if (this.options.overflow) {
      el.appendChild(more);
      this.moreButton = more;
    }

    const firstButton = el.querySelector('.maxi-btn');
    if (firstButton) firstButton.tabIndex = 0;

    el.addEventListener('mousedown', (e) => {
      // Keep the editor selection when pressing toolbar buttons
      if (e.target.closest('.maxi-btn')) e.preventDefault();
    });
    el.addEventListener('keydown', (e) => this._onKeyDown(e));

    if (this.options.overflow && typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => this.scheduleOverflowCheck());
      this._resizeObserver.observe(el);
    }

    return el;
  }

  _addSeparator() {
    const last = this.element.lastElementChild;
    if (!last || last.classList.contains('maxi-sep')) return;
    const sep = document.createElement('span');
    sep.className = 'maxi-sep';
    sep.setAttribute('role', 'separator');
    sep.setAttribute('aria-orientation', 'vertical');
    this.element.appendChild(sep);
  }

  _createButton(name, def) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `maxi-btn ${def.className || ''}`.trim();
    button.dataset.command = name;
    button.tabIndex = -1;
    const label = tooltip(def);
    button.setAttribute('aria-label', label);
    button.dataset.tip = label;

    const isDropdown = typeof def.menu === 'function';
    const lead = def.icon ? icon(def.icon) : '';
    const text = def.className && def.className.includes('maxi-btn-wide') ? '<span class="maxi-btn-label"></span>' : '';
    const fallbackText = !def.icon && !def.render ? `<span class="maxi-btn-label">${escapeHTML(def.label)}</span>` : '';
    button.innerHTML = `<span class="maxi-btn-lead">${lead}</span>${text}${fallbackText}${isDropdown ? icon('chevron', 'maxi-chevron') : ''}`;

    if (isDropdown || def.opensPopover) {
      button.setAttribute('aria-haspopup', isDropdown ? 'menu' : 'dialog');
      button.setAttribute('aria-expanded', 'false');
    }
    if (def.isActive) button.setAttribute('aria-pressed', 'false');

    button.addEventListener('click', () => this._activate(name, def, button));
    return button;
  }

  _activate(name, def, button) {
    if (button.disabled) return;
    if (typeof def.menu === 'function') {
      if (this.menu.isOpen && this.menu.popover.anchor === button) {
        this.menu.close();
        return;
      }
      this.menu.open(button, def.menu(this.editor));
      return;
    }
    if (typeof def.run === 'function') {
      def.run(this.editor, button);
      return;
    }
    if (def.command) this.editor.executeCommand(def.command, def.value === undefined ? null : def.value);
  }

  _openMoreMenu() {
    if (this.menu.isOpen && this.menu.popover.anchor === this.moreButton) {
      this.menu.close();
      return;
    }
    const items = [];
    this.entries.filter(e => e.button.hidden).forEach(({ name, def, button }) => {
      if (typeof def.menu === 'function') {
        items.push({ type: 'label', label: def.label });
        def.menu(this.editor).forEach(item => items.push(item));
      } else {
        items.push({
          label: def.label,
          icon: def.icon,
          disabled: button.disabled,
          checked: def.isActive ? !!def.isActive(this.editor) : undefined,
          // Popover-based items anchor to the visible "More" button
          run: () => (typeof def.run === 'function' ? def.run(this.editor, this.moreButton) : this._activate(name, def, button))
        });
      }
    });
    this.menu.open(this.moreButton, items);
  }

  /** Buttons that can take focus: shown and enabled */
  _visibleButtons() {
    return [...this.element.querySelectorAll('.maxi-btn')].filter(b => !b.hidden && !b.disabled);
  }

  /**
   * Keeps exactly one tab stop, on a focusable button. A disabled button
   * cannot take focus, so leaving the tab stop on one (e.g. Undo in a new
   * document) would make the whole toolbar unreachable with Tab.
   */
  _ensureTabStop() {
    const focusable = this._visibleButtons();
    if (!focusable.length || focusable.some(b => b.tabIndex === 0)) return;
    this.element.querySelectorAll('.maxi-btn').forEach(b => { b.tabIndex = -1; });
    focusable[0].tabIndex = 0;
  }

  _onKeyDown(e) {
    const buttons = this._visibleButtons();
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    let next = null;
    if (e.key === 'ArrowRight') next = buttons[(index + 1) % buttons.length];
    else if (e.key === 'ArrowLeft') next = buttons[(index - 1 + buttons.length) % buttons.length];
    else if (e.key === 'Home') next = buttons[0];
    else if (e.key === 'End') next = buttons[buttons.length - 1];
    else if (e.key === 'ArrowDown' && document.activeElement.getAttribute('aria-haspopup') === 'menu') {
      e.preventDefault();
      document.activeElement.click();
      return;
    }
    if (!next) return;
    e.preventDefault();
    buttons.forEach(b => { b.tabIndex = -1; });
    next.tabIndex = 0;
    next.focus();
  }

  /** Syncs active/disabled state and dynamic labels with the editor state */
  update() {
    if (!this.element) return;
    const readOnly = this.editor.isReadOnly();
    this.entries.forEach(({ def, button }) => {
      const enabled = (readOnly && !def.alwaysEnabled) ? false : (def.isEnabled ? safe(() => def.isEnabled(this.editor), true) : true);
      button.disabled = !enabled;
      button.setAttribute('aria-disabled', String(!enabled));
      if (def.isActive) button.setAttribute('aria-pressed', String(!!safe(() => def.isActive(this.editor), false)));
      if (def.render) safe(() => def.render(button, this.editor));
    });
    if (this.moreButton) this.moreButton.disabled = readOnly;
    this._ensureTabStop();
  }

  scheduleOverflowCheck() {
    if (this._overflowFrame) return;
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame : (fn) => setTimeout(fn, 16);
    this._overflowFrame = raf(() => {
      this._overflowFrame = null;
      this.updateOverflow();
    });
  }

  /** Hides trailing items that do not fit and shows the "More" button */
  updateOverflow() {
    const el = this.element;
    if (!el || !el.isConnected || !this.moreButton) return;
    this.entries.forEach(e => { e.button.hidden = false; });
    el.querySelectorAll('.maxi-sep').forEach(s => { s.hidden = false; });
    this.moreButton.hidden = true;

    const available = el.clientWidth;
    if (!available || el.scrollWidth <= available) return;

    this.moreButton.hidden = false;
    for (let i = this.entries.length - 1; i >= 0 && el.scrollWidth > available; i--) {
      const button = this.entries[i].button;
      button.hidden = true;
      // Drop the separator that now trails the visible items
      let prev = button.previousElementSibling;
      while (prev && prev.hidden) prev = prev.previousElementSibling;
      if (prev && prev.classList.contains('maxi-sep')) prev.hidden = true;
    }

    this._ensureTabStop();
  }

  getButton(command) {
    return this.buttons.get(command) || null;
  }

  enableButton(command) {
    const button = this.getButton(command);
    if (button) { button.disabled = false; button.setAttribute('aria-disabled', 'false'); }
  }

  disableButton(command) {
    const button = this.getButton(command);
    if (button) { button.disabled = true; button.setAttribute('aria-disabled', 'true'); }
  }

  destroy() {
    if (this._resizeObserver) this._resizeObserver.disconnect();
    if (this.menu) this.menu.destroy();
    if (this.element) this.element.remove();
    this.buttons.clear();
    this.entries = [];
    this.element = null;
  }
}

function safe(fn, fallback) {
  try {
    return fn();
  } catch (e) {
    return fallback;
  }
}
