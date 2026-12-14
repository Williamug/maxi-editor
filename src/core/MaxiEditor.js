/**
 * MaxiEditor
 * A lightweight, customizable rich text editor built on ProseMirror.
 * Copyright © 2024 William Asaba
 */

import { EditorState, Plugin, PluginKey } from 'prosemirror-state';
import { EditorView, Decoration, DecorationSet } from 'prosemirror-view';
import { DOMParser as PMDOMParser, DOMSerializer } from 'prosemirror-model';
import { baseKeymap, toggleMark } from 'prosemirror-commands';
import { keymap } from 'prosemirror-keymap';
import { history, undo, redo, undoDepth, redoDepth, closeHistory } from 'prosemirror-history';
import { undoInputRule } from 'prosemirror-inputrules';
import { dropCursor } from 'prosemirror-dropcursor';
import { gapCursor } from 'prosemirror-gapcursor';

import { schema } from './schema.js';
import { Sanitizer } from './Sanitizer.js';
import { CommandRegistry } from './CommandRegistry.js';
import { KeyboardHandler } from './KeyboardHandler.js';
import {
  setBlock, setAlign, indent, outdent, toggleList, insertHorizontalRule,
  setTextColor, setHighlight, setFontFamily, clearFormatting, setLink, removeLink,
  insertImage, splitAnyListItem, sinkAnyListItem, liftAnyListItem, toggleTask
} from './commands.js';
import { buildInputRules } from './inputRules.js';
import { BubbleMenu, DEFAULT_BUBBLE_ITEMS } from '../ui/BubbleMenu.js';
import { SlashMenu, builtInSlashCommands } from '../ui/SlashMenu.js';
import { imageControls } from '../ui/ImageControls.js';
import { TaskItemView } from '../ui/TaskItemView.js';
import { Toolbar } from '../ui/Toolbar.js';
import { PopoverManager } from '../ui/Popover.js';
import { createBuiltInItems } from '../ui/toolbarItems.js';
import { icon } from '../ui/icons.js';
import { escapeHTML } from './Sanitizer.js';

const DEFAULT_FONTS = [
  { label: 'Sans serif', value: 'ui-sans-serif, system-ui, sans-serif' },
  { label: 'Serif', value: 'Georgia, \'Times New Roman\', serif' },
  { label: 'Monospace', value: 'ui-monospace, Menlo, Consolas, monospace' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'Times New Roman', value: '\'Times New Roman\', serif' },
  { label: 'Courier New', value: '\'Courier New\', monospace' },
  { label: 'Verdana', value: 'Verdana, sans-serif' }
];

const placeholderKey = new PluginKey('maxiPlaceholder');
const eventsKey = new PluginKey('maxiEvents');

export class MaxiEditor {
  /**
   * @param {HTMLElement} element - Element to turn into an editor (a <div> or a <textarea>)
   * @param {Object} config - Configuration options (see README)
   */
  constructor(element, config = {}) {
    if (!element || element.nodeType !== 1) {
      throw new Error('MaxiEditor: a DOM element is required');
    }

    const defaults = {
      toolbar: ['bold', 'italic', 'underline'],
      height: '200px',
      minHeight: null,
      maxHeight: null,
      width: null,
      placeholder: 'Start typing...',
      plugins: [],
      maxHistorySize: 100,
      sanitize: true,
      sanitizerOptions: {},
      theme: 'light',
      accentColor: null,
      statusBar: false,
      readOnly: false,
      autofocus: false,
      spellcheck: true,
      fonts: DEFAULT_FONTS,
      headingLevels: [1, 2, 3, 4, 5, 6],
      keyboardShortcuts: true,
      customShortcuts: {},
      pasteAsPlainText: false,
      colorPalette: null,
      ariaLabel: 'Rich text editor',
      bubbleMenu: true,
      slashCommands: true,
      markdownShortcuts: true,
      typography: true,
      imageResize: true
    };
    // Explicit `undefined` values fall back to defaults instead of erasing them.
    const provided = Object.fromEntries(Object.entries(config).filter(([, v]) => v !== undefined));
    this.config = { ...defaults, ...provided };
    // Sanitization is opt-out only: nothing but an explicit `false` disables it.
    this.config.sanitize = config.sanitize !== false;

    this.schema = schema;
    this.commandRegistry = new CommandRegistry();
    this.sanitizer = new Sanitizer(this.config.sanitizerOptions || {});
    this.toolbarItems = new Map(Object.entries(createBuiltInItems()));
    this.slashCommands = new Map();
    this.bubbleMenu = null;
    this.slashMenu = null;
    this.popovers = new PopoverManager(this);
    this.isFullscreen = false;
    this._listeners = new Map();
    this._readOnly = !!this.config.readOnly;
    this._destroyed = false;
    this._mediaQuery = null;
    this._classObserver = null;

    this._mount(element);
    this._createView();
    this._registerCoreCommands();
    if (this.config.slashCommands !== false) {
      builtInSlashCommands(this).forEach(item => this.registerSlashCommand(item));
    }
    this._applyPlugins(this.config.plugins || []);

    // Created after the plugins so their items (link, colours) are available
    if (this.config.bubbleMenu !== false) {
      this.bubbleMenu = new BubbleMenu(this, Array.isArray(this.config.bubbleMenu) ? this.config.bubbleMenu : DEFAULT_BUBBLE_ITEMS);
      this.addProseMirrorPlugin(this.bubbleMenu.plugin());
    }

    if (this.config.toolbar && this.config.toolbar.length) {
      this.toolbar = new Toolbar(this, this.config.toolbar);
      this.container.insertBefore(this.toolbar.create(), this.container.firstChild);
      this.toolbar.update();
      this.toolbar.scheduleOverflowCheck();
    } else {
      this.toolbar = null;
    }

    this._renderStatus();
    if (this.config.autofocus) this.focus();
  }

  // ------------------------------------------------------------------------
  // Setup
  // ------------------------------------------------------------------------

  _mount(element) {
    let initial;
    if (element.tagName === 'TEXTAREA') {
      // Progressive enhancement: keep the textarea for form submission
      this.textarea = element;
      initial = element.value;
      // A page restored from an HTML snapshot (wire:navigate, Turbo, htmx
      // history) still has a copy of the old editor next to the textarea
      const stale = element.nextElementSibling;
      if (stale && stale.classList.contains('maxi-root') && !stale.maxiEditorInstance) stale.remove();
      this.container = document.createElement('div');
      element.insertAdjacentElement('afterend', this.container);
      element.hidden = true;
      this._bindTextarea(element);
    } else {
      this.textarea = null;
      this.container = element;
      // Restored from an HTML snapshot: take the content out of the old editor
      const staleContent = element.classList.contains('maxi-root') && element.querySelector(':scope > .maxi-scroll .maxi-content');
      if (staleContent) element.innerHTML = staleContent.innerHTML;
      initial = element.innerHTML.trim();
      this._originalHTML = element.innerHTML;
      element.innerHTML = '';
    }
    if (this.config.content !== undefined && this.config.content !== null) initial = this.config.content;

    this.container.classList.add('maxi', 'maxi-root');
    this.container.maxiEditorInstance = this;
    this._applyTheme();

    this.contentWrap = document.createElement('div');
    this.contentWrap.className = 'maxi-scroll';
    this.container.appendChild(this.contentWrap);

    // Screen-reader announcements (e.g. "Bold on" after Mod-B)
    this.liveRegion = document.createElement('div');
    this.liveRegion.className = 'maxi-sr-only';
    this.liveRegion.setAttribute('role', 'status');
    this.liveRegion.setAttribute('aria-live', 'polite');
    this.container.appendChild(this.liveRegion);

    this.statusElement = document.createElement('div');
    this.statusElement.className = 'maxi-status';
    this.statusElement.hidden = !this.config.statusBar;
    this.container.appendChild(this.statusElement);

    this.setHeight(this.config.height);
    if (this.config.minHeight) this.contentWrap.style.minHeight = this.config.minHeight;
    if (this.config.maxHeight) this.contentWrap.style.maxHeight = this.config.maxHeight;
    if (this.config.width) this.setWidth(this.config.width);

    this._initialContent = initial || '';
  }

  /**
   * Keeps the textarea and the editor in step both ways, so anything bound to
   * the textarea works unchanged: forms, Livewire's wire:model, Alpine's
   * x-model, or code that sets textarea.value.
   * - Editing fires 'input' on the textarea, and 'change' when it loses focus
   *   after an edit; leaving the editor fires 'blur'.
   * - Setting textarea.value from code updates the editor (without firing
   *   events back), and so does resetting the form.
   */
  _bindTextarea(textarea) {
    const native = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
    Object.defineProperty(textarea, 'value', {
      configurable: true,
      enumerable: true,
      get() { return native.get.call(this); },
      set: (value) => {
        native.set.call(textarea, value);
        if (this._writingTextarea || !this.view || this._destroyed) return;
        const html = value == null ? '' : String(value);
        if (html !== this.getContent()) this.setContent(html, { emitChange: false });
      }
    });

    this._onFormReset = () => {
      // The form restores the textarea's default value after this event
      setTimeout(() => {
        if (!this._destroyed) this.setContent(native.get.call(textarea), { emitChange: false });
      });
    };
    this._form = textarea.form;
    if (this._form) this._form.addEventListener('reset', this._onFormReset);

    // The browser can't show its validation message on a hidden textarea (and
    // would block the form silently), so the editor shows it instead
    this._onInvalid = (event) => {
      event.preventDefault();
      this._setInvalid(true);
      const form = textarea.form;
      // Only the first invalid field takes the focus, as the browser would do.
      // (Reads validity directly: matching ':invalid' can fire 'invalid' again.)
      const firstInvalid = form && Array.from(form.elements).find(el => el.willValidate && !el.validity.valid);
      if (!form || firstInvalid === textarea) {
        this.focus();
        if (textarea.validationMessage) this.notify(textarea.validationMessage, 'error');
      }
    };
    textarea.addEventListener('invalid', this._onInvalid);
  }

  _setInvalid(invalid) {
    if (this._invalid === invalid) return;
    this._invalid = invalid;
    this.container.classList.toggle('is-invalid', invalid);
    if (this.view) {
      if (invalid) this.view.dom.setAttribute('aria-invalid', 'true');
      else this.view.dom.removeAttribute('aria-invalid');
    }
  }

  /** Writes the editor's content to the textarea without updating the editor */
  _writeTextarea(html) {
    this._writingTextarea = true;
    try { this.textarea.value = html; } finally { this._writingTextarea = false; }
  }

  _createView() {
    const editor = this;
    const nodes = this.schema.nodes;

    this.keyboardHandler = new KeyboardHandler(this, this.config.customShortcuts, this.config.keyboardShortcuts !== false);

    // The slash menu goes first so it sees Enter/Tab/arrows before other keymaps
    if (this.config.slashCommands !== false) this.slashMenu = new SlashMenu(this);

    const plugins = [
      ...(this.slashMenu ? [this.slashMenu.plugin()] : []),
      this.keyboardHandler.plugin(),
      // Backspace right after a Markdown shortcut restores the typed text
      keymap({ Backspace: undoInputRule }),
      keymap({
        Enter: splitAnyListItem,
        'Shift-Enter': (state, dispatch) => {
          if (dispatch) dispatch(state.tr.replaceSelectionWith(nodes.hard_break.create()).scrollIntoView());
          return true;
        },
        'Mod-Enter': (state, dispatch) => {
          if (dispatch) dispatch(state.tr.replaceSelectionWith(nodes.hard_break.create()).scrollIntoView());
          return true;
        },
        Backspace: (state, dispatch) => {
          // Backspace at the start of an empty heading/code block turns it into text
          const { $from, empty } = state.selection;
          if (!empty || $from.parentOffset !== 0) return false;
          const parent = $from.parent;
          if (parent.type === nodes.heading || parent.type === nodes.code_block) {
            return setBlock('p')(state, dispatch);
          }
          return false;
        },
        Escape: () => {
          if (editor.isFullscreen) { editor.toggleFullscreen(false); return true; }
          return false;
        }
      }),
      keymap(baseKeymap),
      history({ depth: this.config.maxHistorySize }),
      dropCursor({ color: 'var(--maxi-accent)', width: 2 }),
      gapCursor(),
      this._placeholderPlugin(),
      this._eventsPlugin()
    ];
    if (this.config.markdownShortcuts !== false || this.config.typography !== false) {
      plugins.push(buildInputRules(this.schema, {
        headingLevels: this.config.headingLevels,
        typography: this.config.typography !== false,
        markdown: this.config.markdownShortcuts !== false
      }));
    }
    if (this.config.imageResize !== false) plugins.push(imageControls(this));

    const state = EditorState.create({
      doc: this._parse(this._initialContent),
      plugins
    });

    this.view = new EditorView(this.contentWrap, {
      state,
      editable: () => !this._readOnly,
      attributes: {
        class: 'maxi-content',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': this.config.ariaLabel,
        spellcheck: String(!!this.config.spellcheck)
      },
      dispatchTransaction: (tr) => this._dispatch(tr),
      nodeViews: {
        task_item: (node, view, getPos) => new TaskItemView(node, view, getPos)
      },
      transformPastedHTML: (html) => (this.config.sanitize ? this.sanitizer.sanitize(html) : html),
      handlePaste: (view, event) => {
        if (!this.config.pasteAsPlainText || !event.clipboardData) return false;
        const text = event.clipboardData.getData('text/plain');
        if (!text) return false;
        view.pasteText(text);
        return true;
      }
    });

    // v2 compatibility: `element` is the editable element
    this.element = this.view.dom;
  }

  _placeholderPlugin() {
    const editor = this;
    return new Plugin({
      key: placeholderKey,
      props: {
        decorations(state) {
          const doc = state.doc;
          const first = doc.firstChild;
          if (doc.childCount !== 1 || !first.isTextblock || first.content.size !== 0) return null;
          const text = editor.config.placeholder;
          if (!text) return null;
          return DecorationSet.create(doc, [
            Decoration.node(0, first.nodeSize, { class: 'maxi-placeholder', 'data-placeholder': text })
          ]);
        }
      }
    });
  }

  _eventsPlugin() {
    const editor = this;
    return new Plugin({
      key: eventsKey,
      props: {
        handleDOMEvents: {
          focus() {
            editor.container.classList.add('is-focused');
            editor._emit('focus');
            return false;
          },
          blur() {
            editor.container.classList.remove('is-focused');
            editor._emit('blur');
            const textarea = editor.textarea;
            if (textarea) {
              if (editor._textareaDirty) {
                editor._textareaDirty = false;
                textarea.dispatchEvent(new Event('change', { bubbles: true }));
              }
              textarea.dispatchEvent(new FocusEvent('blur'));
            }
            return false;
          }
        },
        handleClickOn(view, pos, node) {
          // Let plugins react to clicks on nodes (e.g. images)
          editor._emit('clickNode', { pos, node });
          return false;
        }
      }
    });
  }

  _dispatch(tr) {
    if (this._destroyed) return;
    const previous = this.view.state;
    const state = previous.apply(tr);
    this.view.updateState(state);

    if (tr.docChanged) {
      if (this.textarea) {
        this._writeTextarea(this.getContent());
        if (this._invalid && this.textarea.validity.valid) this._setInvalid(false);
        if (!tr.getMeta('maxiSilent')) {
          this._textareaDirty = true;
          this.textarea.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      this._renderStatus();
      this._emit('change', { transaction: tr });
    }
    if (tr.docChanged || !previous.selection.eq(state.selection) || tr.storedMarksSet) {
      if (this.toolbar) this.toolbar.update();
      this._emit('selectionChange', { transaction: tr });
    }
  }

  _registerCoreCommands() {
    const { marks, nodes } = this.schema;
    const reg = (name, handler) => this.commandRegistry.register(name, handler);
    const pm = (command) => () => this.run(command);

    reg('bold', pm(toggleMark(marks.bold)));
    reg('italic', pm(toggleMark(marks.italic)));
    reg('underline', pm(toggleMark(marks.underline)));
    reg('strikethrough', pm(toggleMark(marks.strike)));
    reg('code', pm(toggleMark(marks.code)));
    reg('clearFormatting', pm(clearFormatting));

    reg('undo', pm(undo));
    reg('redo', pm(redo));

    reg('justifyLeft', pm(setAlign('left')));
    reg('justifyCenter', pm(setAlign('center')));
    reg('justifyRight', pm(setAlign('right')));
    reg('justifyFull', pm(setAlign('justify')));

    reg('insertUnorderedList', pm(toggleList(nodes.bullet_list)));
    reg('insertOrderedList', pm(toggleList(nodes.ordered_list)));
    reg('indent', pm(indent));
    reg('outdent', pm(outdent));
    reg('listIndent', () => this.run(sinkAnyListItem, { focus: false }));
    reg('listOutdent', () => this.run(liftAnyListItem, { focus: false }));
    reg('insertTaskList', pm(toggleList(nodes.task_list)));
    reg('toggleTask', (pos) => this.run(toggleTask(typeof pos === 'number' ? pos : undefined)));

    reg('formatBlock', (value) => this.run(setBlock(value)));
    reg('paragraph', pm(setBlock('p')));
    [1, 2, 3, 4, 5, 6].forEach(level => reg(`heading${level}`, pm(setBlock(`h${level}`))));
    reg('blockquote', pm(setBlock('blockquote')));
    reg('codeBlock', () => this.run(setBlock(this.state.selection.$from.parent.type === nodes.code_block ? 'p' : 'pre')));
    reg('insertHorizontalRule', pm(insertHorizontalRule));

    reg('fontName', (value) => this.run(setFontFamily(value)));
    reg('setTextColor', (value) => this.run(setTextColor(value)));
    reg('setHighlight', (value) => this.run(setHighlight(value)));
    reg('setLink', (attrs) => this.run(setLink(typeof attrs === 'string' ? { href: attrs } : (attrs || {}))));
    reg('unsetLink', pm(removeLink));
    reg('setImage', (attrs) => this.run(insertImage(attrs)));

    reg('fullscreen', () => this.toggleFullscreen());

    // v2 compatibility: strikethrough was a plugin; keep the old name working
    reg('strikeThrough', pm(toggleMark(marks.strike)));
  }

  _applyPlugins(plugins) {
    plugins.forEach(plugin => {
      try {
        if (plugin && typeof plugin.init === 'function') plugin.init(this);
      } catch (error) {
        console.error('MaxiEditor: failed to initialize plugin', plugin && plugin.name, error);
      }
    });
  }

  // ------------------------------------------------------------------------
  // Extension API (for plugins)
  // ------------------------------------------------------------------------

  /** Current ProseMirror state */
  get state() {
    return this.view.state;
  }

  /**
   * Runs a ProseMirror command against the editor
   * @param {Function} command - (state, dispatch, view) => boolean
   * @param {{focus?: boolean}} options
   * @returns {boolean}
   */
  run(command, { focus = true } = {}) {
    if (this._readOnly) return false;
    const result = command(this.view.state, (tr) => this.view.dispatch(tr), this.view);
    if (focus && result) this.view.focus();
    return result;
  }

  /**
   * Whether a registered command (or a ProseMirror command) can run now
   * @param {string|Function} command
   */
  can(command) {
    if (this._readOnly) return false;
    if (typeof command === 'function') return command(this.view.state, undefined, this.view);
    if (command === 'undo') return undoDepth(this.view.state) > 0;
    if (command === 'redo') return redoDepth(this.view.state) > 0;
    if (command === 'indent') return indent(this.view.state);
    if (command === 'outdent') return outdent(this.view.state);
    return this.commandRegistry.has(command);
  }

  /**
   * Registers a command
   * @param {string} name
   * @param {Function} handler - (value, editor) => any
   */
  registerCommand(name, handler) {
    this.commandRegistry.register(name, (value) => handler(value, this));
  }

  /**
   * Executes a registered command
   * @param {string} name
   * @param {*} [value]
   * @returns {*}
   */
  executeCommand(name, value = null) {
    return this.commandRegistry.execute(name, value);
  }

  /**
   * Adds or replaces a toolbar item definition (see ui/toolbarItems.js)
   * @param {string} name
   * @param {Object} definition
   */
  registerToolbarItem(name, definition) {
    this.toolbarItems.set(name, { group: 'custom', ...definition });
  }

  /**
   * Adds an entry to the slash ("/") menu
   * @param {{id: string, label: string, hint?: string, icon?: string, keywords?: string[],
   *          group?: string, command?: string, value?: any, run?: (editor) => void}} item
   */
  registerSlashCommand(item) {
    if (!item || !item.id || !item.label) throw new Error('MaxiEditor: slash commands need an id and a label');
    this.slashCommands.set(item.id, item);
  }

  /**
   * Adds a ProseMirror plugin to the running editor
   * @param {Plugin} plugin
   */
  addProseMirrorPlugin(plugin) {
    const state = this.view.state;
    this.view.updateState(state.reconfigure({ plugins: [...state.plugins, plugin] }));
  }

  /**
   * Adds a keyboard shortcut
   * @param {string} key - e.g. 'Mod-Shift-t'
   * @param {string|Function} command - Command name or (editor) => boolean
   */
  addShortcut(key, command, description = '') {
    this.keyboardHandler.register(key, command, description);
  }

  // ------------------------------------------------------------------------
  // Content
  // ------------------------------------------------------------------------

  _parse(html) {
    const clean = this.config.sanitize ? this.sanitizer.sanitize(html || '') : (html || '');
    const doc = document.implementation.createHTMLDocument('');
    const wrapper = doc.createElement('div');
    wrapper.innerHTML = clean;
    return PMDOMParser.fromSchema(this.schema).parse(wrapper);
  }

  /** @returns {string} HTML content ('' when the editor is empty) */
  getContent() {
    if (this.isEmpty()) return '';
    const fragment = DOMSerializer.fromSchema(this.schema).serializeFragment(this.view.state.doc.content);
    const div = document.createElement('div');
    div.appendChild(fragment);
    return div.innerHTML;
  }

  /** Alias of getContent() */
  getHTML() {
    return this.getContent();
  }

  /** @returns {Object} The document as JSON */
  getJSON() {
    return this.view.state.doc.toJSON();
  }

  /** @returns {string} Plain text, blocks separated by blank lines */
  getText() {
    const doc = this.view.state.doc;
    return doc.textBetween(0, doc.content.size, '\n\n', '\n');
  }

  /**
   * Replaces the content
   * @param {string} html - HTML (sanitized unless `sanitize: false`)
   * @param {{addToHistory?: boolean, emitChange?: boolean}} options
   */
  setContent(html, { addToHistory = false, emitChange = true } = {}) {
    const doc = this._parse(typeof html === 'string' ? html : '');
    this._replaceDoc(doc, { addToHistory, emitChange });
  }

  /**
   * Replaces the content from JSON produced by getJSON()
   * @param {Object} json
   */
  setJSON(json, { addToHistory = false, emitChange = true } = {}) {
    const doc = this.schema.nodeFromJSON(json);
    doc.check();
    this._replaceDoc(doc, { addToHistory, emitChange });
  }

  _replaceDoc(doc, { addToHistory, emitChange }) {
    const state = this.view.state;
    const tr = state.tr.replaceWith(0, state.doc.content.size, doc.content);
    // Content set from code is its own undo step, never merged with typing
    if (addToHistory) closeHistory(tr);
    else tr.setMeta('addToHistory', false);
    if (!emitChange) tr.setMeta('maxiSilent', true);
    this._silent = !emitChange;
    this.view.dispatch(tr);
    this._silent = false;
  }

  /** @returns {boolean} */
  isEmpty() {
    const doc = this.view.state.doc;
    if (doc.childCount !== 1) return false;
    const first = doc.firstChild;
    // An empty heading or code block still says something about the content
    return first.type === this.schema.nodes.paragraph && first.content.size === 0;
  }

  /**
   * @returns {{characters:number, charactersWithSpaces:number, words:number, paragraphs:number, sentences:number, lines:number, readingTimeMinutes:number}}
   */
  getStats() {
    const doc = this.view.state.doc;
    const text = doc.textBetween(0, doc.content.size, '\n', '\n');
    const trimmed = text.trim();
    const words = trimmed === '' ? 0 : trimmed.split(/\s+/).length;
    let paragraphs = 0;
    doc.descendants((node) => {
      if (node.isTextblock) {
        if (node.textContent.trim() !== '') paragraphs++;
        return false;
      }
      return true;
    });
    return {
      characters: text.replace(/\s/g, '').length,
      charactersWithSpaces: text.replace(/\n/g, '').length,
      words,
      paragraphs,
      sentences: trimmed === '' ? 0 : ((trimmed.match(/[.!?]+(\s|$)/g) || []).length || 1),
      lines: trimmed === '' ? 0 : trimmed.split('\n').length,
      readingTimeMinutes: Math.ceil(words / 200)
    };
  }

  // ------------------------------------------------------------------------
  // View & state
  // ------------------------------------------------------------------------

  focus() {
    if (this.view) this.view.focus();
  }

  blur() {
    if (this.view && this.view.hasFocus()) this.view.dom.blur();
  }

  hasFocus() {
    return !!this.view && this.view.hasFocus();
  }

  /** @param {boolean} readOnly */
  setReadOnly(readOnly) {
    this._readOnly = !!readOnly;
    this.container.classList.toggle('is-readonly', this._readOnly);
    this.view.setProps({ editable: () => !this._readOnly });
    if (this.toolbar) this.toolbar.update();
  }

  isReadOnly() {
    return this._readOnly;
  }

  /** @param {string} height - e.g. '400px' or 'auto' */
  setHeight(height) {
    this.contentWrap.style.height = height && height !== 'auto' ? height : '';
  }

  /** @param {string} width - e.g. '800px' */
  setWidth(width) {
    this.container.style.width = width || '';
  }

  /** @param {boolean} [on] - Omit to toggle */
  toggleFullscreen(on = !this.isFullscreen) {
    this.isFullscreen = !!on;
    this.container.classList.toggle('is-fullscreen', this.isFullscreen);
    document.documentElement.classList.toggle('maxi-has-fullscreen', this.isFullscreen);
    if (this.toolbar) {
      this.toolbar.update();
      this.toolbar.scheduleOverflowCheck();
    }
    this.focus();
    return true;
  }

  // ------------------------------------------------------------------------
  // Theme
  // ------------------------------------------------------------------------

  /**
   * @param {'light'|'dark'|'auto'|'class'} theme - 'auto' follows the
   *   operating system; 'class' follows a "dark" class on <html> (Tailwind's
   *   class-based dark mode, Flux, and most dark mode switches)
   */
  setTheme(theme) {
    this.config.theme = theme;
    this._applyTheme();
  }

  /** @param {string|null} color - CSS colour for buttons, focus rings and links */
  setAccentColor(color) {
    this.config.accentColor = color;
    this._applyTheme();
  }

  _resolvedTheme() {
    if (this.config.theme === 'dark') return 'dark';
    if (this.config.theme === 'class') {
      return typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    if (this.config.theme === 'auto' && typeof window.matchMedia === 'function') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }

  _applyTheme() {
    this._watchTheme();
    this.applyThemeTo(this.container);
    if (this.popovers) this.popovers.all.forEach(p => this.applyThemeTo(p.element));
  }

  /** Listens for what the theme follows ('auto': the system, 'class': <html>), and only that */
  _watchTheme() {
    const theme = this._destroyed ? null : this.config.theme;
    if (theme === 'auto' && !this._mediaQuery && typeof window.matchMedia === 'function') {
      this._mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      this._onSchemeChange = () => this._applyTheme();
      this._mediaQuery.addEventListener('change', this._onSchemeChange);
    } else if (theme !== 'auto' && this._mediaQuery) {
      this._mediaQuery.removeEventListener('change', this._onSchemeChange);
      this._mediaQuery = null;
    }
    if (theme === 'class' && !this._classObserver && typeof MutationObserver !== 'undefined') {
      let last = this._resolvedTheme();
      this._classObserver = new MutationObserver(() => {
        const now = this._resolvedTheme();
        if (now !== last) { last = now; this._applyTheme(); }
      });
      this._classObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } else if (theme !== 'class' && this._classObserver) {
      this._classObserver.disconnect();
      this._classObserver = null;
    }
  }

  /** Copies the theme and accent colour onto an element (used by popovers) */
  applyThemeTo(el) {
    el.classList.add('maxi-root');
    el.dataset.maxiTheme = this._resolvedTheme();
    if (this.config.accentColor) el.style.setProperty('--maxi-accent', this.config.accentColor);
    else el.style.removeProperty('--maxi-accent');
  }

  // ------------------------------------------------------------------------
  // Notifications
  // ------------------------------------------------------------------------

  /**
   * Shows a short, non-blocking message (replaces alert())
   * @param {string} message
   * @param {'info'|'success'|'error'} [type]
   */
  notify(message, type = 'info') {
    let region = document.querySelector('.maxi-toasts');
    if (!region) {
      region = document.createElement('div');
      region.className = 'maxi-toasts';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    this.applyThemeTo(region);
    const toast = document.createElement('div');
    toast.className = `maxi-toast is-${type}`;
    const iconName = type === 'error' ? 'alert' : type === 'success' ? 'checkCircle' : 'info';
    toast.innerHTML = `${icon(iconName)}<span>${escapeHTML(message)}</span>`;
    region.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('is-leaving');
      setTimeout(() => toast.remove(), 200);
    }, 3000);
    this._emit('notify', { message, type });
  }

  /**
   * Reads a short message to screen-reader users without showing anything
   * @param {string} message
   */
  announce(message) {
    if (!this.liveRegion) return;
    // Clear first so repeating the same message is announced again
    this.liveRegion.textContent = '';
    setTimeout(() => { if (this.liveRegion) this.liveRegion.textContent = message; }, 30);
  }

  // ------------------------------------------------------------------------
  // Events
  // ------------------------------------------------------------------------

  /**
   * Subscribes to an event: 'change', 'focus', 'blur', 'selectionChange', 'destroy'
   * @returns {Function} Unsubscribe function
   */
  on(event, handler) {
    if (!this._listeners.has(event)) this._listeners.set(event, new Set());
    this._listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    const set = this._listeners.get(event);
    if (set) set.delete(handler);
  }

  _emit(event, detail = {}) {
    if (event === 'change' && this._silent) return;
    const callbackName = { change: 'onChange', focus: 'onFocus', blur: 'onBlur', selectionChange: 'onSelectionChange' }[event];
    if (callbackName && typeof this.config[callbackName] === 'function') {
      try { this.config[callbackName](this, detail); } catch (e) { console.error(e); }
    }
    const set = this._listeners.get(event);
    if (set) set.forEach(fn => { try { fn(this, detail); } catch (e) { console.error(e); } });
  }

  _renderStatus() {
    if (!this.statusElement || this.statusElement.hidden) return;
    const stats = this.getStats();
    this.statusElement.innerHTML = `
      <span>${stats.words.toLocaleString()} ${stats.words === 1 ? 'word' : 'words'}</span>
      <span>${stats.characters.toLocaleString()} characters</span>
      <span>${Math.max(1, stats.readingTimeMinutes)} min read</span>`;
  }

  // ------------------------------------------------------------------------
  // v2 compatibility
  // ------------------------------------------------------------------------

  /** v2 History-like facade */
  get history() {
    const editor = this;
    return {
      undo: () => editor.run(undo),
      redo: () => editor.run(redo),
      canUndo: () => undoDepth(editor.view.state) > 0,
      canRedo: () => redoDepth(editor.view.state) > 0,
      depth: () => undoDepth(editor.view.state),
      clear: () => {
        const s = editor.view.state;
        editor.view.updateState(EditorState.create({ doc: s.doc, selection: s.selection, plugins: s.plugins }));
        if (editor.toolbar) editor.toolbar.update();
      }
    };
  }

  // ------------------------------------------------------------------------
  // Lifecycle
  // ------------------------------------------------------------------------

  /** Removes the editor and restores the original element with the current content */
  destroy() {
    if (this._destroyed) return;
    const html = this.getContent();
    this._emit('destroy');
    this._destroyed = true;

    if (this.isFullscreen) document.documentElement.classList.remove('maxi-has-fullscreen');
    this._watchTheme(); // stops listening, now that the editor is destroyed
    this.popovers.destroy();
    if (this.bubbleMenu) this.bubbleMenu.destroy();
    if (this.slashMenu) this.slashMenu.destroy();
    if (this.toolbar) this.toolbar.destroy();
    this.keyboardHandler.destroy();
    this.view.destroy();
    this.commandRegistry.clear();
    this._listeners.clear();

    if (this.textarea) {
      if (this._form) this._form.removeEventListener('reset', this._onFormReset);
      this.textarea.removeEventListener('invalid', this._onInvalid);
      delete this.textarea.value; // back to the native value property
      this.textarea.value = html;
      this.textarea.hidden = false;
      this.container.remove();
    } else {
      const el = this.container;
      delete el.maxiEditorInstance;
      el.classList.remove('maxi', 'maxi-root', 'is-focused', 'is-fullscreen', 'is-readonly');
      delete el.dataset.maxiTheme;
      el.style.removeProperty('--maxi-accent');
      el.innerHTML = html;
    }

    this.element = null;
    this.toolbar = null;
    this.liveRegion = null;
  }

  /**
   * Creates an editor
   * @param {string|HTMLElement} selector - CSS selector or element
   * @param {Object} config
   * @returns {MaxiEditor}
   */
  static set(selector, config = {}) {
    const element = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!element) {
      throw new Error(`Editor element not found: ${selector}`);
    }
    return new MaxiEditor(element, config);
  }
}

export default MaxiEditor;
