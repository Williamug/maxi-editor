/**
 * The part of the React, Vue and Svelte components that does the work, so
 * they behave the same and each framework file stays a thin adapter.
 *
 * The editor gets an element of its own inside the host element: the
 * framework never renders or diffs anything ProseMirror manages.
 */
import { MaxiEditor } from '../core/MaxiEditor.js';
import { presets, withToolbarPlugins } from '../auto.js';

/** Options the editor can change without being recreated, and how */
const LIVE_OPTIONS = {
  theme: 'setTheme',
  readOnly: 'setReadOnly',
  accentColor: 'setAccentColor',
  height: 'setHeight',
  width: 'setWidth'
};

/**
 * The editor options for a component's options: a preset ('full' unless
 * another is named) with the given options over it, and the plugins the
 * toolbar needs added.
 * @param {object} options
 * @returns {object}
 */
export function resolveOptions(options = {}) {
  const { preset = 'full', ...rest } = options;
  let base = presets[preset];
  if (!base) {
    console.warn(`MaxiEditor: unknown preset "${preset}", using "full"`);
    base = presets.full;
  }
  const config = { ...base };
  // Undefined means "not given" (as framework props usually are)
  Object.keys(rest).forEach(key => { if (rest[key] !== undefined) config[key] = rest[key]; });
  return withToolbarPlugins(config);
}

export class EditorBinding {
  /**
   * @param {HTMLElement} host - Element the editor is added to
   * @param {object} options - Editor options, plus `preset`
   * @param {string} [value] - Initial HTML
   * @param {{change?: Function, focus?: Function, blur?: Function}} [handlers]
   */
  constructor(host, options = {}, value = '', handlers = {}) {
    this.handlers = handlers;
    this.options = { ...options };
    this.lastValue = value;

    this.element = document.createElement('div');
    host.appendChild(this.element);

    const config = resolveOptions(options);
    config.content = value == null ? '' : value;
    this.editor = new MaxiEditor(this.element, config);

    this.editor.on('change', () => {
      const html = this.editor.getContent();
      this.lastValue = html;
      if (this.handlers.change) this.handlers.change(html, this.editor);
    });
    this.editor.on('focus', () => { if (this.handlers.focus) this.handlers.focus(this.editor); });
    this.editor.on('blur', () => { if (this.handlers.blur) this.handlers.blur(this.editor); });
  }

  /**
   * Shows a value set from outside. Does nothing when the value is the one
   * the editor last reported or was last given, so typing isn't interrupted
   * by its own echo and unrelated re-renders don't reset the content.
   * @param {string|null|undefined} value
   */
  setValue(value) {
    if (value === undefined || value === null || !this.editor) return;
    if (value === this.lastValue) return;
    this.lastValue = value;
    if (value !== this.editor.getContent()) this.editor.setContent(value, { emitChange: false });
  }

  /**
   * Applies the options that can change at runtime. Others (toolbar,
   * plugins...) are read when the editor is created.
   * @param {object} options
   */
  update(options = {}) {
    if (!this.editor) return;
    Object.keys(LIVE_OPTIONS).forEach(key => {
      if (options[key] === this.options[key]) return;
      this.options[key] = options[key];
      const value = options[key];
      if (key === 'readOnly') this.editor.setReadOnly(!!value);
      else if (key === 'theme') this.editor.setTheme(value || 'light');
      else if (key === 'accentColor') this.editor.setAccentColor(value || null);
      else if (value !== undefined) this.editor[LIVE_OPTIONS[key]](value);
    });
  }

  destroy() {
    if (!this.editor) return;
    this.editor.destroy();
    this.element.remove();
    this.editor = null;
  }
}
