// Type definitions for maxi-editor 3
// The runtime is plain JavaScript; these describe its public API.

import type { EditorState, Plugin as ProseMirrorPlugin, Transaction, Command } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';
import type { Schema, Node as ProseMirrorNode } from 'prosemirror-model';

/**
 * 'auto' follows the operating system. 'class' follows a "dark" class on
 * <html>, as set by Tailwind's class-based dark mode, Flux and most dark
 * mode switches.
 */
export type Theme = 'light' | 'dark' | 'auto' | 'class';
export type NotifyType = 'info' | 'success' | 'error';

/** Built-in toolbar items. Plugins add more (see MaxiEditorPlugin), and '|' adds a separator. */
export type BuiltInToolbarItem =
  | 'undo' | 'redo' | 'headingSelector' | 'fontSelector'
  | 'bold' | 'italic' | 'underline' | 'strikethrough' | 'code' | 'clearFormatting'
  | 'align' | 'justifyLeft' | 'justifyCenter' | 'justifyRight' | 'justifyFull'
  | 'insertUnorderedList' | 'insertOrderedList' | 'taskList' | 'outdent' | 'indent'
  | 'blockquote' | 'codeBlock' | 'horizontalRule' | 'fullscreen'
  // Added by the built-in plugins
  | 'textColor' | 'backgroundColor' | 'highlight' | 'insertLink' | 'removeLink' | 'insertImage' | 'insertTable'
  // Aliases
  | 'heading' | 'blockType' | 'font' | 'strike' | 'bulletList' | 'checklist' | 'todo' | 'orderedList'
  | 'quote' | 'divider' | 'hr' | 'link' | 'unlink' | 'table' | 'image' | 'color'
  | '|';

/** A toolbar item name: a built-in one or one registered by a plugin */
export type ToolbarItemName = BuiltInToolbarItem | (string & {});

/** Anything with a static init(editor): see "Writing a plugin" in the README */
export interface MaxiEditorPlugin {
  init(editor: MaxiEditor): void;
}

export interface FontOption {
  label: string;
  value: string;
}

export interface SanitizerOptions {
  allowedTags?: string[];
  allowedAttributes?: Record<string, string[]>;
  allowedStyles?: string[];
  domPurifyConfig?: Record<string, unknown>;
}

export interface MaxiEditorConfig {
  toolbar?: ToolbarItemName[];
  plugins?: MaxiEditorPlugin[];
  /** Initial HTML. Defaults to the element's content or the textarea's value. */
  content?: string;
  /** Height of the editing area, or 'auto' to grow with the content */
  height?: string;
  minHeight?: string | null;
  maxHeight?: string | null;
  width?: string | null;
  placeholder?: string;
  theme?: Theme;
  accentColor?: string | null;
  statusBar?: boolean;
  readOnly?: boolean;
  autofocus?: boolean;
  spellcheck?: boolean;
  ariaLabel?: string;
  fonts?: FontOption[];
  headingLevels?: number[];
  /** true, false, or the item names to show in the floating toolbar */
  bubbleMenu?: boolean | ToolbarItemName[];
  slashCommands?: boolean;
  markdownShortcuts?: boolean;
  typography?: boolean;
  imageResize?: boolean;
  autolink?: boolean;
  /** Only an explicit false disables sanitizing */
  sanitize?: boolean;
  sanitizerOptions?: SanitizerOptions;
  pasteAsPlainText?: boolean;
  maxHistorySize?: number;
  keyboardShortcuts?: boolean;
  /** Extra shortcuts, e.g. { 'Mod-Shift-t': 'insertTable' } */
  customShortcuts?: Record<string, string>;
  colorPalette?: string[] | null;

  onChange?: (editor: MaxiEditor, detail: { transaction: Transaction }) => void;
  onFocus?: (editor: MaxiEditor) => void;
  onBlur?: (editor: MaxiEditor) => void;
  onSelectionChange?: (editor: MaxiEditor, detail: { transaction: Transaction }) => void;

  /** ImageUploadPlugin: max size in bytes */
  maxImageSize?: number;
  /** ImageUploadPlugin: accepted MIME types */
  allowedImageTypes?: string[];
  maxImageWidth?: number;
  maxImageHeight?: number;
  /** Upload an image and resolve to its URL, instead of embedding a data URL */
  uploadImage?: (file: File) => Promise<string>;
}

export interface ContentOptions {
  /** Make the change undoable (default false) */
  addToHistory?: boolean;
  /** Fire 'change' (and the textarea's 'input' event) (default true) */
  emitChange?: boolean;
}

export interface EditorStats {
  characters: number;
  charactersWithSpaces: number;
  words: number;
  paragraphs: number;
  sentences: number;
  lines: number;
  readingTimeMinutes: number;
}

export interface MaxiEditorEvents {
  change: { transaction: Transaction };
  selectionChange: { transaction: Transaction };
  focus: Record<string, never>;
  blur: Record<string, never>;
  destroy: Record<string, never>;
  notify: { message: string; type: NotifyType };
  clickNode: { pos: number; node: ProseMirrorNode };
}

export interface MenuItem {
  label: string;
  icon?: string;
  shortcut?: string;
  checked?: boolean;
  disabled?: boolean;
  run?: (editor: MaxiEditor) => void;
  [key: string]: unknown;
}

export interface ToolbarItemDefinition {
  label: string;
  /** A built-in icon name; omit for a text button */
  icon?: string;
  group?: string;
  /** A registered command name */
  command?: string;
  shortcut?: string;
  isActive?: (editor: MaxiEditor) => boolean;
  isEnabled?: (editor: MaxiEditor) => boolean;
  menu?: (editor: MaxiEditor) => MenuItem[];
  run?: (editor: MaxiEditor, button: HTMLButtonElement) => void;
}

export interface SlashCommand {
  id: string;
  label: string;
  hint?: string;
  icon?: string;
  group?: string;
  keywords?: string[];
  command?: string;
  run?: (editor: MaxiEditor) => void;
}

export interface HistoryFacade {
  undo(): boolean;
  redo(): boolean;
  canUndo(): boolean;
  canRedo(): boolean;
  depth(): number;
  clear(): void;
}

export class MaxiEditor {
  /** @param element A <div> (its HTML becomes the content) or a <textarea> (kept in step for forms) */
  constructor(element: HTMLElement, config?: MaxiEditorConfig);
  /** Creates an editor on the element matching a selector */
  static set(selector: string | HTMLElement, config?: MaxiEditorConfig): MaxiEditor;

  readonly config: Required<Pick<MaxiEditorConfig, 'toolbar' | 'height' | 'placeholder' | 'theme'>> & MaxiEditorConfig;
  /** The editor's outer element */
  readonly container: HTMLElement;
  /** The editable element */
  readonly element: HTMLElement;
  /** The textarea the editor was created from, if any */
  readonly textarea: HTMLTextAreaElement | null;
  readonly toolbar: unknown | null;
  readonly isFullscreen: boolean;
  readonly history: HistoryFacade;
  /** ProseMirror, for advanced use */
  readonly view: EditorView;
  readonly state: EditorState;
  readonly schema: Schema;

  getContent(): string;
  getHTML(): string;
  setContent(html: string, options?: ContentOptions): void;
  getJSON(): Record<string, unknown>;
  setJSON(json: Record<string, unknown>, options?: ContentOptions): void;
  getText(): string;
  isEmpty(): boolean;
  getStats(): EditorStats;

  focus(): void;
  blur(): void;
  hasFocus(): boolean;
  setReadOnly(readOnly: boolean): void;
  isReadOnly(): boolean;
  setHeight(height: string): void;
  setWidth(width: string): void;
  toggleFullscreen(on?: boolean): void;
  setTheme(theme: Theme): void;
  setAccentColor(color: string | null): void;
  /** Applies the editor's theme to an element outside it (e.g. a custom popup) */
  applyThemeTo(element: HTMLElement): void;

  /** Shows a short toast */
  notify(message: string, type?: NotifyType): void;
  /** Reads a message to screen-reader users without showing anything */
  announce(message: string): void;

  on<K extends keyof MaxiEditorEvents>(event: K, handler: (editor: MaxiEditor, detail: MaxiEditorEvents[K]) => void): () => void;
  off<K extends keyof MaxiEditorEvents>(event: K, handler: (editor: MaxiEditor, detail: MaxiEditorEvents[K]) => void): void;

  /** Runs a ProseMirror command */
  run(command: Command, options?: { focus?: boolean }): boolean;
  /** Whether a ProseMirror command, or a registered command name, can run now */
  can(command: Command | string): boolean;
  registerCommand(name: string, handler: (value: unknown, editor: MaxiEditor) => boolean | void): void;
  executeCommand(name: string, value?: unknown): boolean;
  registerToolbarItem(name: string, definition: ToolbarItemDefinition): void;
  registerSlashCommand(item: SlashCommand): void;
  addShortcut(key: string, command: string, description?: string): void;
  addProseMirrorPlugin(plugin: ProseMirrorPlugin): void;

  /** Removes the editor and puts the current HTML back into the original element */
  destroy(): void;
}

export default MaxiEditor;

// Built-in plugins
export declare const HighlightPlugin: MaxiEditorPlugin;
export declare const InsertLinkPlugin: MaxiEditorPlugin;
export declare const StrikeThroughPlugin: MaxiEditorPlugin;
export declare const RemoveLinkPlugin: MaxiEditorPlugin;
export declare const TablePlugin: MaxiEditorPlugin;
export declare const TextColorPlugin: MaxiEditorPlugin;
export declare const BackgroundColorPlugin: MaxiEditorPlugin;
export declare const ImageUploadPlugin: MaxiEditorPlugin;

// Creating editors from markup: <textarea data-maxi-editor></textarea>
export type PresetName = 'full' | 'minimal';
export declare const presets: Record<PresetName, MaxiEditorConfig>;
/** Creates editors for every [data-maxi-editor] element inside root (default: document) */
export declare function autoInit(root?: ParentNode): MaxiEditor[];
/** Creates editors now and for elements added later; destroys those whose element is removed */
export declare function startAutoInit(): void;
export declare function stopAutoInit(): void;
/** Creates an editor for one element, or returns the one it has */
export declare function initElement(element: HTMLElement, overrides?: MaxiEditorConfig): MaxiEditor;
/** Reads an element's configuration from data-maxi-editor and its attributes */
export declare function configFromElement(element: HTMLElement): MaxiEditorConfig;
/** An uploadImage function that uploads through Livewire (used for data-maxi-uploads) */
export declare function livewireImageUploader(element: HTMLElement): ((file: File) => Promise<string>) | null;

// Utilities
export declare class Sanitizer {
  constructor(options?: SanitizerOptions);
  sanitize(html: string): string;
}
export declare function escapeHTML(text: string): string;
export declare function isSafeURL(value: string, options?: { allowDataImage?: boolean }): boolean;
export declare function normalizeShortcut(key: string): string;
export declare const schema: Schema;
export declare class Modal {
  constructor(options: Record<string, unknown>);
  show(): void;
  close(): void;
}
export declare class ColorPicker {
  constructor(options: Record<string, unknown>);
}

declare global {
  interface HTMLElement {
    /** The editor created for this element by data-maxi-editor */
    maxiEditor?: MaxiEditor;
  }
  interface HTMLElementEventMap {
    'maxi:init': CustomEvent<{ editor: MaxiEditor }>;
  }
}
