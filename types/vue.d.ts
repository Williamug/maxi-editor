import type { DefineComponent, ShallowRef } from 'vue';
import type { MaxiEditor as Editor } from './index.js';
import type { MaxiEditorComponentOptions } from './frameworks.js';

export type { MaxiEditorComponentOptions } from './frameworks.js';

export interface MaxiEditorVueProps extends MaxiEditorComponentOptions {
  /** v-model */
  modelValue?: string;
  /** Any options, as one object (props win) */
  options?: MaxiEditorComponentOptions;
  /** Adds a hidden input with this name holding the HTML, for form posts */
  name?: string;
  'onUpdate:modelValue'?: (html: string) => void;
  onChange?: (html: string, editor: Editor) => void;
  onFocus?: (editor: Editor) => void;
  onBlur?: (editor: Editor) => void;
  onReady?: (editor: Editor) => void;
}

/** What a template ref to the component exposes */
export interface MaxiEditorVueExposed {
  /** The MaxiEditor instance (null until mounted) */
  editor: Editor | null;
}

export declare const MaxiEditor: DefineComponent<MaxiEditorVueProps>;
export default MaxiEditor;
