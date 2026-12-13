// Options shared by the React, Vue and Svelte components
import type { MaxiEditor, MaxiEditorConfig } from './index.js';

// Omit<> would drop every named option, because MaxiEditorConfig has an
// index signature (for plugin options); key remapping keeps them
type Without<T, K extends PropertyKey> = { [P in keyof T as P extends K ? never : P]: T[P] };

/** Editor options, plus a preset to start from */
export interface MaxiEditorComponentOptions extends Without<MaxiEditorConfig, 'onChange' | 'onFocus' | 'onBlur' | 'content'> {
  /** 'full' (the default) or 'minimal', or a name added to `presets` */
  preset?: 'full' | 'minimal' | (string & {});
}

export interface MaxiEditorComponentCallbacks {
  /** The content changed (typing, commands); setting the value doesn't call it */
  onChange?: (html: string, editor: MaxiEditor) => void;
  onFocus?: (editor: MaxiEditor) => void;
  onBlur?: (editor: MaxiEditor) => void;
  /** The editor was created */
  onReady?: (editor: MaxiEditor) => void;
}
