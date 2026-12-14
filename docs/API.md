# API reference

Everything MaxiEditor exposes, in one place. For a guided introduction, start with [Getting started](GETTING_STARTED.md).

- [Creating an editor](#creating-an-editor)
- [Options](#options)
- [Toolbar items](#toolbar-items)
- [Methods](#methods)
- [Commands](#commands)
- [Events](#events)
- [Properties](#properties)
- [Creating editors from markup](#creating-editors-from-markup)
- [Plugins](#plugins)
- [Utilities](#utilities)
- [Styling](#styling)
- [TypeScript](#typescript)

## Creating an editor

```js
const editor = MaxiEditor.set('#editor', options);           // a CSS selector or an element
const editor = new MaxiEditor(document.getElementById('editor'), options);
```

The element can be:

- **A `<div>`** (or any element): its HTML becomes the content and the element becomes the editor's outer container.
- **A `<textarea>`**: it's hidden and kept up to date in both directions, so forms submit the HTML and code bound to the textarea keeps working (see [Textarea events](#textarea-events)). The editor is inserted after it.

Or skip JavaScript and write `<textarea data-maxi-editor>`: see [Creating editors from markup](#creating-editors-from-markup).

In React, Vue or Svelte, use the components instead: see [React, Vue and Svelte](FRAMEWORKS.md).

`MaxiEditor.set()` throws if the selector matches nothing. Creating a second editor on the same element isn't supported: call `destroy()` first.

## Options

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `toolbar` | `string[]` | `['bold', 'italic', 'underline']` | [Toolbar items](#toolbar-items), in order. Related items are grouped automatically; add `'|'` to place separators yourself. `[]` hides the toolbar. |
| `plugins` | `Plugin[]` | `[]` | [Plugins](#plugins) to load. Toolbar items from plugins need their plugin. |
| `content` | `string` | the element's HTML | Initial HTML. Defaults to the element's content or the textarea's value. |
| `height` | `string` | `'200px'` | Height of the editing area, or `'auto'` to grow with the content. |
| `minHeight` / `maxHeight` | `string` | – | Limits for the editing area, useful with `height: 'auto'`. |
| `width` | `string` | – | Width of the editor. |
| `placeholder` | `string` | `'Start typing...'` | Shown while the editor is empty. |
| `theme` | `'light'`, `'dark'`, `'auto'` or `'class'` | `'light'` | `'auto'` follows the operating system, and `'class'` a `dark` class on `<html>` (Tailwind's class-based dark mode, Flux, and most dark mode switches). Both update when it changes. |
| `accentColor` | `string` | `#4f46e5` | Colour of active buttons, focus rings, links and the caret. |
| `statusBar` | `boolean` | `false` | Word count, characters and reading time under the editor. |
| `readOnly` | `boolean` | `false` | Start in read-only mode. |
| `autofocus` | `boolean` | `false` | Focus the editor when it's created. |
| `spellcheck` | `boolean` | `true` | Browser spell checking. |
| `ariaLabel` | `string` | `'Rich text editor'` | Accessible name of the editing area. With `data-maxi-editor`, the textarea's `<label>` is used. |
| `fonts` | `{label, value}[]` | 7 common fonts | Choices in `fontSelector`. |
| `headingLevels` | `number[]` | `[1, 2, 3, 4, 5, 6]` | Heading levels offered in `headingSelector`, the slash menu and Markdown shortcuts. |
| `bubbleMenu` | `boolean` or `string[]` | `true` | The floating toolbar on text selection. Pass item names to choose its buttons (default: bold, italic, underline, strikethrough, code, link, text colour, highlight; unavailable ones are skipped). |
| `slashCommands` | `boolean` | `true` | The `/` menu and its "Type / for commands" hint. |
| `markdownShortcuts` | `boolean` | `true` | Markdown-style formatting while typing (see [Keyboard shortcuts](KEYBOARD_SHORTCUTS.md)). |
| `typography` | `boolean` | `true` | `--` becomes an em dash and `...` an ellipsis. |
| `imageResize` | `boolean` | `true` | Resize handle and image toolbar (alt text, sizes, remove) on selected images. |
| `autolink` | `boolean` | `true` | Link URLs as they're typed, and link selected text when a URL is pasted over it (`InsertLinkPlugin`). |
| `sanitize` | `boolean` | `true` | Sanitize HTML passed to `setContent()` and pasted HTML. Only an explicit `false` turns it off. |
| `sanitizerOptions` | `object` | `{}` | Override `allowedTags`, `allowedAttributes`, `allowedStyles`, or pass `domPurifyConfig`. |
| `pasteAsPlainText` | `boolean` | `false` | Remove all formatting from pasted content. |
| `maxHistorySize` | `number` | `100` | Undo steps to keep. |
| `keyboardShortcuts` | `boolean` | `true` | The built-in keyboard shortcuts. |
| `customShortcuts` | `object` | `{}` | Extra shortcuts, such as `{ 'Mod-Shift-t': 'insertTable' }` (key → [command](#commands)). |
| `colorPalette` | `string[]` | built in | Swatches in the colour picker. |
| `onChange` | `(editor, { transaction }) => void` | – | Called after every content change. Also `onFocus`, `onBlur` and `onSelectionChange`. See [Events](#events). |
| `maxImageSize` | `number` | `5242880` (5 MB) | Largest image accepted, in bytes (`ImageUploadPlugin`). |
| `allowedImageTypes` | `string[]` | JPEG, PNG, GIF, WebP | Accepted MIME types (`ImageUploadPlugin`). |
| `maxImageWidth` / `maxImageHeight` | `number` | `800` / `600` | Larger images are scaled down before they're embedded (`ImageUploadPlugin`, when there's no `uploadImage`). |
| `uploadImage` | `(file) => Promise<string>` | – | Upload images to your server and resolve to their URL, instead of embedding them as data URLs. See [Uploading images](FORMS.md#uploading-images). |

## Toolbar items

Built in:

| Group | Items |
| --- | --- |
| History | `undo`, `redo` |
| Block | `headingSelector` (the text style menu), `fontSelector` |
| Text | `bold`, `italic`, `underline`, `strikethrough`, `code`, `clearFormatting` |
| Alignment | `align` (a menu), or `justifyLeft`, `justifyCenter`, `justifyRight`, `justifyFull` |
| Lists | `insertUnorderedList`, `insertOrderedList`, `taskList`, `outdent`, `indent` |
| Blocks | `blockquote`, `codeBlock`, `horizontalRule` |
| View | `fullscreen` |

From plugins:

| Item | Plugin |
| --- | --- |
| `textColor` | `TextColorPlugin` |
| `highlight` | `HighlightPlugin` |
| `backgroundColor` | `BackgroundColorPlugin` (the same as `highlight`; kept for v2 configurations) |
| `insertLink` | `InsertLinkPlugin` |
| `removeLink` | `RemoveLinkPlugin` |
| `insertTable` | `TablePlugin` |
| `insertImage` | `ImageUploadPlugin` |

Load `TextColorPlugin` and `HighlightPlugin` together to get one picker with Text and Highlight tabs.

Short names also work: `heading` and `blockType` (`headingSelector`), `font`, `strike`, `bulletList`, `orderedList`, `checklist` and `todo` (`taskList`), `quote`, `divider` and `hr` (`horizontalRule`), `link`, `unlink`, `table`, `image` and `color` (`textColor`).

When the toolbar runs out of space, the items that don't fit move into a "More" menu.

## Methods

**Content**

| Method | Description |
| --- | --- |
| `getContent()` / `getHTML()` | The content as HTML, or `''` when the editor is empty. |
| `setContent(html, { addToHistory, emitChange })` | Replaces the content (sanitized unless `sanitize: false`). It can't be undone unless `addToHistory: true`. `emitChange: false` doesn't fire `change` (or the textarea's `input`). |
| `getJSON()` / `setJSON(json, options)` | The document as JSON, for storage or processing. Same options as `setContent`. |
| `getText()` | Plain text, with blocks separated by blank lines. |
| `isEmpty()` | Whether the document is empty. |
| `getStats()` | `{ characters, charactersWithSpaces, words, paragraphs, sentences, lines, readingTimeMinutes }` |

**State and look**

| Method | Description |
| --- | --- |
| `focus()` / `blur()` / `hasFocus()` | Focus management. |
| `setReadOnly(boolean)` / `isReadOnly()` | Turn editing off and on. |
| `setTheme('light' \| 'dark' \| 'auto' \| 'class')` | Change the theme. |
| `setAccentColor(color)` | Change the accent colour; `null` restores the default. |
| `applyThemeTo(element)` | Give an element outside the editor (such as your own popup) the editor's theme and accent. |
| `setHeight(value)` / `setWidth(value)` | Resize the editor. |
| `toggleFullscreen(on?)` | Enter or leave full screen. Escape also leaves it. |
| `notify(message, type?)` | Show a short message (`'info'`, `'success'` or `'error'`). |
| `announce(message)` | Read a message to screen-reader users without showing anything. |

**Extending**

| Method | Description |
| --- | --- |
| `executeCommand(name, value?)` | Run a [command](#commands). Returns whether it ran. |
| `registerCommand(name, (value, editor) => boolean)` | Add a command. |
| `registerToolbarItem(name, definition)` | Add a toolbar item (see [Plugins](#plugins)). |
| `registerSlashCommand(item)` | Add an entry to the `/` menu. |
| `addShortcut(key, command)` | Add a keyboard shortcut, such as `addShortcut('Mod-Shift-d', 'insertTimestamp')`. |
| `run(prosemirrorCommand)` / `can(command)` | Run a ProseMirror command, or check whether a command can run now. |
| `addProseMirrorPlugin(plugin)` | Add a ProseMirror plugin. |
| `on(event, handler)` / `off(event, handler)` | Listen for [events](#events). `on` returns a function that removes the listener. |
| `destroy()` | Remove the editor and put the current HTML back into the original element. |

## Commands

Run with `editor.executeCommand(name, value)`, or use in `customShortcuts` and toolbar items. Editing commands do nothing (and return `false`) in read-only mode.

| Command | Value |
| --- | --- |
| `bold`, `italic`, `underline`, `strikethrough`, `code`, `clearFormatting` | – |
| `undo`, `redo` | – |
| `paragraph`, `heading1` … `heading6`, `blockquote`, `codeBlock`, `insertHorizontalRule` | – |
| `formatBlock` | A tag: `'p'`, `'h1'` … `'h6'`, `'blockquote'` or `'pre'` |
| `justifyLeft`, `justifyCenter`, `justifyRight`, `justifyFull` | – |
| `insertUnorderedList`, `insertOrderedList`, `insertTaskList`, `indent`, `outdent` | – |
| `fontName` | A CSS font family, or `null` to remove it |
| `setTextColor`, `setHighlight` | A colour, or `null` to remove it (needs the colour plugins) |
| `setLink` | A URL, or `{ href, title, target }` |
| `unsetLink` | – |
| `setImage` | `{ src, alt, width }` |
| `insertTable` | – (needs `TablePlugin`; then `addRowBefore`, `addRowAfter`, `addColumnBefore`, `addColumnAfter`, `deleteRow`, `deleteColumn`, `deleteTable`, `toggleHeaderRow`, `mergeCells`, `splitCell`) |
| `insertImage` | `{ src, alt, width }` inserts an image; no value opens the file picker (`ImageUploadPlugin`) |
| `insertLink` | A URL (or `{ href, title, target }`) links the selection; no value opens the link editor (`InsertLinkPlugin`) |
| `removeLink`, `textColor`, `highlight` | – (`removeLink` removes the link; the others open the colour picker) |
| `fullscreen` | – |

```js
editor.executeCommand('heading2');
editor.executeCommand('setLink', 'https://example.com');
editor.executeCommand('setTextColor', '#dc2626');
```

## Events

Listen with `on()`, or pass the matching `on…` option:

```js
const stop = editor.on('change', (editor, { transaction }) => save(editor.getContent()));
stop(); // remove the listener
```

| Event | Option | Detail | When |
| --- | --- | --- | --- |
| `change` | `onChange` | `{ transaction }` | The content changed (typing, commands, `setContent`) |
| `selectionChange` | `onSelectionChange` | `{ transaction }` | The selection or content changed |
| `focus` | `onFocus` | – | The editor got the focus |
| `blur` | `onBlur` | – | The editor lost the focus |
| `notify` | – | `{ message, type }` | A message was shown with `notify()` |
| `clickNode` | – | `{ pos, node }` | A node (such as an image) was clicked |
| `destroy` | – | – | The editor is being destroyed |

`setContent(html, { emitChange: false })` doesn't fire `change`.

### Textarea events

An editor created on a `<textarea>` makes the textarea behave like an ordinary input, so other code (forms, Livewire's `wire:model`, Alpine's `x-model`, form libraries, `FormData`) keeps working:

| On the textarea | When |
| --- | --- |
| `input` (bubbles) | After every change in the editor |
| `change` (bubbles) | When the editor loses the focus after a change |
| `blur` | When the editor loses the focus |
| `invalid` | Handled for you: when the form is submitted and the textarea is `required` but empty (or fails another constraint), the editor is outlined, focused, marked `aria-invalid` and shows the browser's message |

And in the other direction:

- **`textarea.value = html`** replaces the editor's content (sanitized, without firing `input` back).
- **`form.reset()`** restores the editor to the textarea's original content.
- **`textarea.value`** always holds the current HTML.

`destroy()` puts the textarea back as it was, holding the current HTML.

### `maxi:init`

Editors created from markup fire a `maxi:init` event (which bubbles) on their element:

```js
document.addEventListener('maxi:init', (event) => {
  const editor = event.detail.editor;
  editor.on('change', () => console.log(editor.getContent()));
});
```

## Properties

| Property | Description |
| --- | --- |
| `config` | The options in effect. |
| `container` | The editor's outer element. |
| `element` | The editable element. |
| `textarea` | The textarea the editor was created from, or `null`. |
| `toolbar` | The toolbar, or `null` without one. |
| `history` | `undo()`, `redo()`, `canUndo()`, `canRedo()`, `depth()`, `clear()` |
| `isFullscreen` | Whether the editor is in full screen. |
| `view`, `state`, `schema` | ProseMirror's view, current state and schema, for advanced use. |

Editors created from markup are also available on their element: `document.querySelector('#body').maxiEditor`.

## Creating editors from markup

```html
<textarea name="body" data-maxi-editor></textarea>
<textarea name="summary" data-maxi-editor="minimal"></textarea>
<textarea name="notes" data-maxi-editor='{"toolbar": ["bold", "italic"], "height": "300px"}'></textarea>
<div data-maxi-editor><p>Works on a div too.</p></div>
```

The value of `data-maxi-editor` is:

- **empty**: the `full` preset;
- **a preset name**: `full` or `minimal`;
- **JSON options**: any of the [options](#options) that can be written as JSON. These start from the editor's own defaults (a bold, italic and underline toolbar), not from a preset: add `"preset": "full"` or `"preset": "minimal"` to start from one, as in `{"preset": "full", "theme": "class"}`.

The plugins the toolbar needs are added for you. The element's `placeholder`, `readonly`, `disabled` and `autofocus` attributes and its `<label>` (or `aria-label`) are used, unless the JSON sets those options itself. Inside a Livewire component, `data-maxi-uploads` uploads images through Livewire (see [Laravel](LARAVEL.md#image-uploads)).

| Preset | Toolbar | Height |
| --- | --- | --- |
| `full` | undo, redo, text style, bold, italic, underline, strikethrough, code, text colour, highlight, alignment, bulleted, numbered and task lists, link, image, table | `300px` |
| `minimal` | bold, italic, underline, link, bulleted and numbered lists | `200px` |

The CDN build (`dist/maxi-editor.min.js`) does this automatically. With a bundler:

```js
import { startAutoInit } from 'maxi-editor';
startAutoInit();
```

| Function | Description |
| --- | --- |
| `startAutoInit()` | Creates editors for every `[data-maxi-editor]` element now (or once the page has loaded), then watches the page: elements added later get an editor, and editors whose element is removed are destroyed. Calling it again does nothing. |
| `stopAutoInit()` | Stops watching the page. Existing editors are kept. |
| `autoInit(root?)` | Creates editors for the `[data-maxi-editor]` elements inside `root` (default: `document`), once. Returns the editors. |
| `initElement(element, overrides?)` | Creates an editor for one element (or returns the one it has), with options merged over its own. Useful for options that can't be written as JSON, such as functions: `initElement(el, { uploadImage: myUpload })`. |
| `configFromElement(element)` | The options an element would get. |
| `presets` | The `full` and `minimal` presets. Change them or add your own, such as `presets.blog = { toolbar: [...] }` used as `data-maxi-editor="blog"`, before the editors are created: with a bundler, before `startAutoInit()`; with the CDN build, in a script right after `maxi-editor.min.js` loaded without `defer`. |

## Plugins

A plugin is any object with a static `init(editor)` method:

```js
class TimestampPlugin {
  static init(editor) {
    editor.registerCommand('insertTimestamp', () => editor.run((state, dispatch) => {
      if (dispatch) dispatch(state.tr.insertText(new Date().toLocaleString()));
      return true;
    }));

    editor.registerToolbarItem('insertTimestamp', {
      label: 'Insert date and time',
      icon: 'plus',          // a built-in icon, or leave it out for a text button
      group: 'insert',
      command: 'insertTimestamp',
      shortcut: 'Mod-Shift-d'
    });
    editor.addShortcut('Mod-Shift-d', 'insertTimestamp');

    editor.registerSlashCommand({
      id: 'timestamp',
      label: 'Date and time',
      hint: 'Insert the current date and time',
      icon: 'plus',
      group: 'Insert',
      keywords: ['date', 'time', 'now'],
      run: (editor) => editor.executeCommand('insertTimestamp')
    });
  }
}

MaxiEditor.set('#editor', { toolbar: ['bold', 'insertTimestamp'], plugins: [TimestampPlugin] });
```

Toolbar item definitions can also have `isActive(editor)`, `isEnabled(editor)`, a `menu(editor)` that returns menu items, or their own `run(editor, button)`. See `src/ui/toolbarItems.js` for the built-in ones.

Built-in plugins: `HighlightPlugin`, `TextColorPlugin`, `BackgroundColorPlugin`, `InsertLinkPlugin`, `RemoveLinkPlugin`, `TablePlugin`, `ImageUploadPlugin`, and `StrikeThroughPlugin` (does nothing now; kept for v2 configurations). In the CDN build they're properties of `MaxiEditor` (`MaxiEditor.TablePlugin`); with a bundler, import them from `maxi-editor` or `maxi-editor/plugins`.

## Utilities

```js
import { Sanitizer, escapeHTML, isSafeURL, schema } from 'maxi-editor';
```

| Export | Description |
| --- | --- |
| `new Sanitizer(options).sanitize(html)` | The sanitizer the editor uses (DOMPurify with the editor's allow-lists). Takes the same options as `sanitizerOptions`. |
| `escapeHTML(text)` | Escapes text for use in HTML. |
| `isSafeURL(url)` | Whether a URL is allowed in links (no `javascript:` and similar). |
| `schema` | The ProseMirror schema. |
| `livewireImageUploader(element)` | The `uploadImage` function used by `data-maxi-uploads`. |

## Styling

The editor's styles are scoped to `.maxi-root`, so they don't affect the rest of the page. Change them with CSS custom properties, on all editors or on one:

```css
.maxi-root {
  --maxi-accent: #0ea5e9;
  --maxi-font: "Inter", system-ui, sans-serif;
  --maxi-font-size: 17px;
  --maxi-radius-lg: 6px;
  --maxi-content-padding: 24px 32px;
}
```

| Property | Default (light) | Used for |
| --- | --- | --- |
| `--maxi-accent` | `#4f46e5` | Active buttons, focus rings, links, caret (or the `accentColor` option) |
| `--maxi-font`, `--maxi-font-mono` | system fonts | Text and code |
| `--maxi-font-size` | `16px` | Content text |
| `--maxi-content-padding` | `20px 24px` | Space around the content |
| `--maxi-radius`, `--maxi-radius-lg` | `8px`, `12px` | Buttons and menus, the editor frame |
| `--maxi-surface`, `--maxi-surface-raised` | `#ffffff` | Editor and menu backgrounds |
| `--maxi-border`, `--maxi-border-strong` | `#e4e4e8`, `#d1d1d8` | Borders |
| `--maxi-text`, `--maxi-text-muted` | `#18181b`, `#5f5f6a` | Text |
| `--maxi-code-bg` | `#f4f4f6` | Inline code and code blocks |
| `--maxi-danger`, `--maxi-success` | `#dc2626`, `#16a34a` | Errors and confirmations |

Dark theme values are set on `.maxi-root[data-maxi-theme="dark"]`. If you change colours, keep text contrast at 4.5:1 or more (see [Accessibility](ACCESSIBILITY.md)).

### Showing saved content

Saved HTML looks the same as in the editor when you display it inside the same classes, without the editor's frame:

```html
<article class="maxi-root maxi-content">
  <!-- the saved HTML, sanitized on your server -->
</article>
```

Use `data-maxi-theme="dark"` on it for the dark colours, and `style="--maxi-content-padding: 0"` to remove the padding. Task lists show read-only checkboxes.

## TypeScript

Types are included in the npm package:

```ts
import MaxiEditor, { TablePlugin, type MaxiEditorConfig } from 'maxi-editor';

const options: MaxiEditorConfig = {
  toolbar: ['bold', 'italic', 'insertTable'],
  plugins: [TablePlugin],
  onChange: (editor) => console.log(editor.getContent())
};

const editor = MaxiEditor.set('#editor', options);
editor.on('change', (editor, { transaction }) => { /* typed */ });
document.querySelector('textarea')!.maxiEditor?.focus();
```

Names include `MaxiEditorConfig`, `MaxiEditorPlugin`, `ToolbarItemName`, `ToolbarItemDefinition`, `SlashCommand`, `MaxiEditorEvents` and `EditorStats`. `view`, `state` and `schema` use ProseMirror's own types.
