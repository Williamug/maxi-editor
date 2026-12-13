/**
 * MaxiEditor - UMD / CDN entry point
 *
 * Bundles the editor, every built-in plugin and the stylesheet so that a
 * single <script> tag gives access to everything:
 *
 *   <script src="maxi-editor.min.js"></script>
 *   MaxiEditor.set('#editor', { plugins: [MaxiEditor.HighlightPlugin] });
 *
 * It also turns every [data-maxi-editor] element into an editor (see auto.js).
 *
 * Bundler users should import from the package root (src/index.js) instead,
 * which keeps plugins tree-shakeable.
 */

import './maxi-editor.css';
import * as MaxiEditorModule from './index.js';

const { default: MaxiEditor, ...namedExports } = MaxiEditorModule;

// Expose plugins and utilities as static properties of the global,
// e.g. MaxiEditor.HighlightPlugin, MaxiEditor.Sanitizer.
Object.assign(MaxiEditor, namedExports);

// <textarea data-maxi-editor> works with no JavaScript: create editors for
// those elements on load and whenever they're added (Livewire, Alpine...).
namedExports.startAutoInit();

export default MaxiEditor;
