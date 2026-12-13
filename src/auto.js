/**
 * Creates editors from markup, with no JavaScript to write:
 *
 *   <textarea name="body" data-maxi-editor></textarea>
 *   <textarea wire:model="body" data-maxi-editor="minimal"></textarea>
 *   <div data-maxi-editor='{"toolbar": ["bold", "italic"], "height": "300px"}'></div>
 *
 * The attribute value is a preset name ('full', the default, or 'minimal') or
 * a JSON configuration. The plugins the toolbar needs are added for you.
 * The textarea's placeholder, readonly, disabled and autofocus attributes and
 * its <label> are used too.
 *
 * Elements added later (by Livewire, Alpine, htmx, wire:navigate...) get an
 * editor as soon as they appear, and editors whose element is removed are
 * destroyed. The editor is available as `element.maxiEditor`, and a
 * 'maxi:init' event (detail: { editor }) is fired on the element.
 *
 * The CDN build starts this automatically. With a bundler:
 *   import { startAutoInit } from 'maxi-editor';
 *   startAutoInit();
 */

import { MaxiEditor } from './core/MaxiEditor.js';
import {
  HighlightPlugin, InsertLinkPlugin, RemoveLinkPlugin, TablePlugin,
  TextColorPlugin, BackgroundColorPlugin, ImageUploadPlugin
} from './plugins/index.js';
import { livewireImageUploader } from './integrations/livewire.js';
import { ITEM_ALIASES } from './ui/toolbarItems.js';

export const SELECTOR = '[data-maxi-editor]';

/** Toolbar item → plugin that provides it */
const ITEM_PLUGINS = {
  highlight: HighlightPlugin,
  insertLink: InsertLinkPlugin,
  removeLink: RemoveLinkPlugin,
  insertTable: TablePlugin,
  textColor: TextColorPlugin,
  backgroundColor: BackgroundColorPlugin,
  insertImage: ImageUploadPlugin
};

export const presets = {
  full: {
    toolbar: [
      'undo', 'redo', 'headingSelector',
      'bold', 'italic', 'underline', 'strikethrough', 'code',
      'textColor', 'highlight', 'align',
      'insertUnorderedList', 'insertOrderedList', 'taskList',
      'insertLink', 'insertImage', 'insertTable'
    ],
    height: '300px'
  },
  minimal: {
    toolbar: ['bold', 'italic', 'underline', 'insertLink', 'insertUnorderedList', 'insertOrderedList'],
    height: '200px'
  }
};

/** Adds the plugins a toolbar needs (keeping any given explicitly) */
export function withToolbarPlugins(config) {
  const plugins = [...(config.plugins || [])];
  (config.toolbar || []).forEach(item => {
    const plugin = ITEM_PLUGINS[item] || ITEM_PLUGINS[ITEM_ALIASES[item]];
    if (plugin && !plugins.includes(plugin)) plugins.push(plugin);
  });
  return { ...config, plugins };
}

function labelText(element) {
  if (element.getAttribute('aria-label')) return element.getAttribute('aria-label');
  const label = element.labels && element.labels[0];
  return label ? label.textContent.trim() : null;
}

/**
 * Reads an element's configuration from data-maxi-editor and its attributes
 * @param {HTMLElement} element
 * @returns {Object}
 */
export function configFromElement(element) {
  const value = (element.getAttribute('data-maxi-editor') || '').trim();
  let config;
  if (!value) {
    config = presets.full;
  } else if (value.startsWith('{')) {
    try {
      config = JSON.parse(value);
    } catch (error) {
      console.error('MaxiEditor: data-maxi-editor is not valid JSON', element, error);
      config = {};
    }
    if (typeof config.preset === 'string' && presets[config.preset]) {
      config = { ...presets[config.preset], ...config };
    }
  } else if (presets[value]) {
    config = presets[value];
  } else {
    console.warn(`MaxiEditor: unknown preset "${value}", using "full"`, element);
    config = presets.full;
  }
  config = { ...config };
  delete config.preset;

  const placeholder = element.getAttribute('placeholder');
  if (placeholder !== null && config.placeholder === undefined) config.placeholder = placeholder;
  if ((element.hasAttribute('readonly') || element.hasAttribute('disabled')) && config.readOnly === undefined) config.readOnly = true;
  if (element.hasAttribute('autofocus') && config.autofocus === undefined) config.autofocus = true;
  const label = labelText(element);
  if (label && config.ariaLabel === undefined) config.ariaLabel = label;

  if (element.hasAttribute('data-maxi-uploads') && !config.uploadImage) {
    const uploader = livewireImageUploader(element);
    if (uploader) config.uploadImage = uploader;
  }
  return withToolbarPlugins(config);
}

const editors = new Set();

/**
 * Creates an editor for one element (or returns the one it already has)
 * @param {HTMLElement} element
 * @param {Object} [overrides] - Configuration merged over the element's own
 * @returns {MaxiEditor}
 */
export function initElement(element, overrides = {}) {
  if (element.maxiEditor && !element.maxiEditor._destroyed) return element.maxiEditor;
  const editor = new MaxiEditor(element, withToolbarPlugins({ ...configFromElement(element), ...overrides }));
  element.maxiEditor = editor;
  editors.add(editor);
  editor.on('destroy', () => {
    editors.delete(editor);
    if (element.maxiEditor === editor) delete element.maxiEditor;
  });
  element.dispatchEvent(new CustomEvent('maxi:init', { bubbles: true, detail: { editor } }));
  return editor;
}

/**
 * Creates editors for every [data-maxi-editor] element inside root
 * @param {ParentNode} [root=document]
 * @returns {MaxiEditor[]}
 */
export function autoInit(root = document) {
  const elements = [];
  if (root.nodeType === 1 && root.matches(SELECTOR)) elements.push(root);
  if (root.querySelectorAll) elements.push(...root.querySelectorAll(SELECTOR));
  return elements
    // Skip elements inside an editor, such as content that mentions the attribute
    .filter(el => !el.closest('.maxi-content'))
    .map(el => {
      try {
        return initElement(el);
      } catch (error) {
        console.error('MaxiEditor: could not create an editor for', el, error);
        return null;
      }
    })
    .filter(Boolean);
}

/** Destroys editors whose element has left the page */
function sweep() {
  editors.forEach(editor => {
    const host = editor.textarea || editor.container;
    if (host && !host.isConnected) editor.destroy();
  });
}

let observer = null;

/**
 * Creates editors now (or once the page has loaded) and keeps doing so as
 * elements are added or removed. Safe to call more than once.
 */
export function startAutoInit() {
  if (observer || typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  const start = () => {
    if (observer) return;
    autoInit(document);
    let sweepQueued = false;
    observer = new MutationObserver(mutations => {
      let removed = false;
      for (const mutation of mutations) {
        if (mutation.removedNodes.length) removed = true;
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1 && !node.closest('.maxi')) autoInit(node);
        });
      }
      // Wait a moment: an element that was only moved is back in the page by then
      if (removed && !sweepQueued) {
        sweepQueued = true;
        setTimeout(() => { sweepQueued = false; sweep(); });
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
}

/** Stops watching the page (existing editors are kept) */
export function stopAutoInit() {
  if (observer) observer.disconnect();
  observer = null;
}
