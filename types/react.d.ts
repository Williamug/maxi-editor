import type { CSSProperties, ForwardRefExoticComponent, RefAttributes } from 'react';
import type { MaxiEditor as Editor } from './index.js';
import type { MaxiEditorComponentCallbacks, MaxiEditorComponentOptions } from './frameworks.js';

export type { MaxiEditorComponentOptions, MaxiEditorComponentCallbacks } from './frameworks.js';

export interface MaxiEditorProps extends MaxiEditorComponentOptions, MaxiEditorComponentCallbacks {
  /** The HTML. Changes from outside update the editor; use with onChange */
  value?: string;
  /** The starting HTML, when you don't pass value */
  defaultValue?: string;
  /** Adds a hidden input with this name holding the HTML, for form posts */
  name?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
}

/** The ref is the MaxiEditor instance (null until it's created) */
export declare const MaxiEditor: ForwardRefExoticComponent<MaxiEditorProps & RefAttributes<Editor | null>>;
export default MaxiEditor;
