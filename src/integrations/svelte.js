/**
 * MaxiEditor for Svelte.
 *
 * An action, which works in Svelte 3, 4 and 5 and needs no build step:
 *
 *   import { maxiEditor } from 'maxi-editor/svelte';
 *   import 'maxi-editor/style.css';
 *
 *   <div use:maxiEditor={{ value, onChange: (html) => (value = html), toolbar: [...] }}></div>
 *
 * On Svelte 5 there's also a component with bind:value:
 *
 *   import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte';
 *   <MaxiEditor bind:value placeholder="Write…" />
 */
import { EditorBinding } from './binding.js';

function split(params = {}) {
  const { value, onChange, onFocus, onBlur, onReady, ...options } = params || {};
  return { value, handlers: { change: onChange, focus: onFocus, blur: onBlur }, onReady, options };
}

/**
 * @param {HTMLElement} node - Element the editor is added to (keep it empty)
 * @param {object} [params] - Editor options, plus value, onChange, onFocus, onBlur, onReady
 */
export function maxiEditor(node, params) {
  const { value, handlers, onReady, options } = split(params);
  const binding = new EditorBinding(node, options, value || '', handlers);
  if (onReady) onReady(binding.editor);

  return {
    update(next) {
      const { value: nextValue, handlers: nextHandlers, options: nextOptions } = split(next);
      binding.handlers = nextHandlers;
      binding.setValue(nextValue);
      binding.update(nextOptions);
    },
    destroy() {
      binding.destroy();
    }
  };
}

export default maxiEditor;
