import type { MaxiEditorComponentCallbacks, MaxiEditorComponentOptions } from './frameworks.js';

export type { MaxiEditorComponentOptions, MaxiEditorComponentCallbacks } from './frameworks.js';

export interface MaxiEditorActionParams extends MaxiEditorComponentOptions, MaxiEditorComponentCallbacks {
  /** The HTML. Changes from outside update the editor */
  value?: string;
}

export interface MaxiEditorActionReturn {
  update(params?: MaxiEditorActionParams): void;
  destroy(): void;
}

/** use:maxiEditor={{ value, onChange }} — Svelte 3, 4 and 5 */
export declare function maxiEditor(node: HTMLElement, params?: MaxiEditorActionParams): MaxiEditorActionReturn;
export default maxiEditor;
