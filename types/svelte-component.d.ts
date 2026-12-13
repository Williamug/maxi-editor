import type { Component } from 'svelte';
import type { MaxiEditor as Editor } from './index.js';
import type { MaxiEditorComponentCallbacks, MaxiEditorComponentOptions } from './frameworks.js';

export interface MaxiEditorSvelteProps extends MaxiEditorComponentOptions, MaxiEditorComponentCallbacks {
  /** bind:value */
  value?: string;
  /** bind:editor gives the MaxiEditor instance */
  editor?: Editor | null;
  /** Adds a hidden input with this name holding the HTML, for form posts */
  name?: string;
  class?: string;
  id?: string;
  style?: string;
}

/** Svelte 5: <MaxiEditor bind:value /> */
declare const MaxiEditor: Component<MaxiEditorSvelteProps, {}, 'value' | 'editor'>;
export default MaxiEditor;
