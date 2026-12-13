/**
 * MaxiEditor - Main Entry Point
 * Exports the editor and all plugins
 */

export { MaxiEditor as default } from './core/MaxiEditor.js';
export { MaxiEditor } from './core/MaxiEditor.js';

// Export plugins
export {
  HighlightPlugin,
  InsertLinkPlugin,
  StrikeThroughPlugin,
  RemoveLinkPlugin,
  TablePlugin,
  TextColorPlugin,
  BackgroundColorPlugin,
  ImageUploadPlugin
} from './plugins/index.js';

// Create editors from markup: <textarea data-maxi-editor></textarea>
export {
  autoInit, startAutoInit, stopAutoInit, initElement, configFromElement, presets
} from './auto.js';
export { livewireImageUploader } from './integrations/livewire.js';

// Export utilities (for advanced users)
export { Sanitizer, escapeHTML, isSafeURL } from './core/Sanitizer.js';
export { Modal } from './ui/Modal.js';
export { ColorPicker } from './ui/ColorPicker.js';
export { schema } from './core/schema.js';
export { normalizeShortcut } from './core/KeyboardHandler.js';
