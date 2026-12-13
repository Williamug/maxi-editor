# MaxiEditor

[![npm](https://img.shields.io/npm/v/maxi-editor?logo=npm)](https://www.npmjs.com/package/maxi-editor)
[![jsDelivr](https://data.jsdelivr.com/v1/package/npm/maxi-editor/badge)](https://www.jsdelivr.com/package/npm/maxi-editor)
[![CI](https://github.com/Williamug/maxi-editor/actions/workflows/ci.yml/badge.svg)](https://github.com/Williamug/maxi-editor/actions/workflows/ci.yml)
![GitHub License](https://img.shields.io/github/license/williamug/maxi-editor)
![WCAG 2.1 AA](https://img.shields.io/badge/accessibility-WCAG%202.1%20AA-4f46e5)

**The rich text editor that works with your stack.** A floating toolbar, slash commands, Markdown shortcuts, tables, task lists and images, with clean, safe HTML out. Put it in a plain form, bind it with Livewire's `wire:model`, or use the React, Vue and Svelte components. Built on [ProseMirror](https://prosemirror.net), free and MIT licensed.

<p align="center">
  <img src="images/maxi-editor-demo.gif" width="800" alt="Typing in MaxiEditor: a Markdown heading, bold text from the floating toolbar, a task list and a table inserted from the slash menu">
</p>

<p align="center">
  <a href="docs/GETTING_STARTED.md"><strong>Get started</strong></a> ·
  <a href="docs/README.md">Documentation</a> ·
  <a href="docs/API.md">API reference</a> ·
  <a href="CHANGELOG.md">Changelog</a>
</p>

## Pick your stack

The same editor, options and HTML everywhere: one npm package, one Composer package.

**Plain HTML.** No build step and no JavaScript to write. The textarea stays in step, so the form submits the HTML:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.css">
<script src="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.js" defer></script>

<textarea name="body" data-maxi-editor required></textarea>
```

**Laravel and Livewire.** `composer require williamug/maxi-editor`, then:

```blade
<x-maxi-editor wire:model="body" />
```

**React, Vue and Svelte.** `npm install maxi-editor`, then:

```jsx
import { MaxiEditor } from 'maxi-editor/react';     // <MaxiEditor value={body} onChange={setBody} />
import { MaxiEditor } from 'maxi-editor/vue';       // <MaxiEditor v-model="body" />
import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte';  // <MaxiEditor bind:value={body} />
```

**Anywhere else.** `MaxiEditor.set('#editor', { toolbar: [...], onChange })`. See [Quick start](#quick-start).

## Why MaxiEditor

- **It behaves like an input.** A textarea-backed editor fires `input` and `change`, follows `textarea.value`, works with `required`, and resets with its form. That's why `wire:model`, Alpine's `x-model` and form libraries need no glue code.
- **Livewire without workarounds.** No hidden inputs or `wire:ignore`. Server-side changes such as `$this->reset('body')` reach the editor, and pasted images upload through Livewire.
- **Server rendering.** The components import on the server, so Next.js, Nuxt and SvelteKit need no client-only wrappers.
- **Safe HTML.** Everything loaded or pasted is sanitized with DOMPurify, and the document schema only allows known elements and safe URLs.
- **Accessible.** Checked with axe against WCAG 2.1 AA in both themes, and fully keyboard operable.
- **Typed.** TypeScript types for the editor, every option and event, and the components.

## Contents

- [A closer look](#a-closer-look)
- [Quick start](#quick-start)
- [Laravel and Livewire](#laravel-and-livewire)
- [React, Vue and Svelte](#react-vue-and-svelte)
- [Installation](#installation)
- [Features](#features)
- [Using the editor in a form](#using-the-editor-in-a-form)
- [Configuration](#configuration)
- [API](#api)
- [Writing a plugin](#writing-a-plugin)
- [Styling](#styling)
- [Accessibility](#accessibility)
- [Upgrading from v2](#upgrading-from-v2)
- [Development](#development)

## A closer look

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Floating toolbar</strong><br>
      Select text and the formatting you use most appears right next to it.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-floating-toolbar-dark.png">
        <img src="images/maxi-editor-floating-toolbar-light.png" alt="Floating formatting toolbar above a text selection">
      </picture>
    </td>
    <td width="50%" valign="top">
      <strong>Slash commands</strong><br>
      Type <code>/</code> on a new line to insert headings, lists, quotes, code, tables and more.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-slash-menu-dark.png">
        <img src="images/maxi-editor-slash-menu-light.png" alt="Slash command menu listing block types">
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Colours</strong><br>
      Text and highlight colours in one picker, with a palette and custom colours.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-colours-dark.png">
        <img src="images/maxi-editor-colours-light.png" alt="Colour picker with Text and Highlight tabs">
      </picture>
    </td>
    <td width="50%" valign="top">
      <strong>Links</strong><br>
      Edit links in place. URLs link themselves as you type, and pasting a URL over text links it.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-link-dark.png">
        <img src="images/maxi-editor-link-light.png" alt="Link preview with open, edit and remove actions">
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Tables</strong><br>
      Pick a size, then add and remove rows and columns, merge cells and resize columns.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-table-dark.png">
        <img src="images/maxi-editor-table-light.png" alt="Table with its actions menu open">
      </picture>
    </td>
    <td width="50%" valign="top">
      <strong>Images</strong><br>
      Paste or drop images, drag the corner to resize, and add alt text.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-image-dark.png">
        <img src="images/maxi-editor-image-light.png" alt="Selected image with a resize handle and an image toolbar">
      </picture>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Task lists</strong><br>
      Checklists you can tick off, from the toolbar, <code>Mod+Shift+9</code> or by typing <code>[ ]</code>.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-task-list-dark.png">
        <img src="images/maxi-editor-task-list-light.png" alt="Task list with checked and unchecked items">
      </picture>
    </td>
    <td width="50%" valign="top">
      <strong>Text styles</strong><br>
      Headings, quotes and code blocks, with a live preview and their shortcuts.<br><br>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="images/maxi-editor-text-styles-dark.png">
        <img src="images/maxi-editor-text-styles-light.png" alt="Text style menu with headings, quote and code block">
      </picture>
    </td>
  </tr>
</table>

Every screenshot comes in a light and a dark version: GitHub shows the one that matches your theme. To try it yourself, run `npm run dev` and open `examples/showcase.html`.

## Quick start

Copy this into an HTML file and open it in a browser:

```html
<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.css">
</head>
<body>
  <div id="editor"><p>Hello, <strong>world</strong>!</p></div>

  <script src="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.js"></script>
  <script>
    const { TextColorPlugin, HighlightPlugin, InsertLinkPlugin, TablePlugin, ImageUploadPlugin } = MaxiEditor;

    const editor = MaxiEditor.set('#editor', {
      toolbar: [
        'undo', 'redo', 'headingSelector',
        'bold', 'italic', 'underline', 'strikethrough', 'code',
        'textColor', 'highlight', 'align',
        'insertUnorderedList', 'insertOrderedList', 'taskList',
        'insertLink', 'insertImage', 'insertTable'
      ],
      plugins: [TextColorPlugin, HighlightPlugin, InsertLinkPlugin, TablePlugin, ImageUploadPlugin],
      theme: 'auto',
      onChange: (editor) => console.log(editor.getContent())
    });
  </script>
</body>
</html>
```

## Laravel and Livewire

```bash
composer require williamug/maxi-editor
```

```blade
<head>
    @maxiEditorAssets
</head>

<x-maxi-editor wire:model="body" />
```

That's it. `wire:model` and its `.live`, `.blur` and `.debounce` modifiers work, and so do server-side changes such as `$this->reset('body')`, validation errors, `@if` and `wire:navigate`. Add the `WithMaxiEditorUploads` trait to the Livewire component and pasted or dropped images are uploaded through Livewire and stored by your app. In plain Blade forms, `<x-maxi-editor name="body" :value="$post->body" />` keeps `old()` input after a failed validation. Works with Laravel 12 and 13 and Livewire 3 and 4.

Full guide: [docs/LARAVEL.md](docs/LARAVEL.md).

## React, Vue and Svelte

Components for each come in the same package (`npm install maxi-editor`); React, Vue and Svelte are optional peer dependencies.

```jsx
// React (and Next.js)
import { MaxiEditor } from 'maxi-editor/react';
<MaxiEditor value={body} onChange={setBody} />
```

```vue
<!-- Vue (and Nuxt) -->
<MaxiEditor v-model="body" />   <!-- import { MaxiEditor } from 'maxi-editor/vue' -->
```

```svelte
<!-- Svelte 5 (and SvelteKit) -->
<MaxiEditor bind:value={body} />   <!-- import MaxiEditor from 'maxi-editor/svelte/MaxiEditor.svelte' -->
```

Every editor option is a prop, the plugins the toolbar needs are added for you, the cursor stays put while the value round-trips, and `name="body"` adds a hidden input for form posts and server actions. They render on the server, so Next.js, Nuxt and SvelteKit need no client-only wrappers. Svelte 3 and 4 get an action, `use:maxiEditor`. Full guide: [docs/FRAMEWORKS.md](docs/FRAMEWORKS.md).

## Installation

### CDN

The UMD build includes the editor, **all built-in plugins**, DOMPurify and the stylesheet. jsDelivr serves it straight from npm; `@3` gets the latest 3.x release, or pin an exact version such as `@3.0.0`:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.css">
<script src="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.js"></script>
```

Plugins are available as properties of the global `MaxiEditor`, for example `MaxiEditor.TablePlugin`. The CDN build also turns every `data-maxi-editor` element into an editor, so you may not need any JavaScript at all (see [Using the editor in a form](#using-the-editor-in-a-form)).

### npm

```bash
npm install maxi-editor
```

```js
import MaxiEditor from 'maxi-editor';
import { HighlightPlugin, InsertLinkPlugin } from 'maxi-editor/plugins';
import 'maxi-editor/style.css';

const editor = MaxiEditor.set('#editor', {
  toolbar: ['bold', 'italic', 'underline', 'highlight', 'insertLink'],
  plugins: [HighlightPlugin, InsertLinkPlugin],
  height: '400px',
  placeholder: 'Enter your description here...'
});
```

TypeScript types are included.

Icons are built in, so the editor makes no extra network requests.

## Features

**Writing**
- **Floating toolbar**: select text and the most used formatting appears next to it.
- **Slash commands**: type `/` to insert blocks. Plugins can add their own entries.
- **Markdown shortcuts**: `# `, `- `, `1. `, `[ ] `, `> `, ```` ``` ````, `---`, `**bold**`, `*italic*`, `` `code` `` and `~~strike~~` format as you type, and Backspace straight away undoes the conversion. `--` and `...` become `—` and `…`.
- **Keyboard shortcuts** for everything: see [docs/KEYBOARD_SHORTCUTS.md](docs/KEYBOARD_SHORTCUTS.md).

**Content**
- Headings, quotes, code blocks, dividers, and nested bulleted, numbered and task lists.
- Text and highlight colours, fonts and alignment.
- Links with in-place editing and automatic linking.
- Tables with header rows, merged cells and resizable columns.
- Images by toolbar, paste or drag and drop, with resizing, alt text and an optional upload hook.

**Look**
- Light, dark and system themes, and your own accent colour.
- A grouped toolbar whose items move into a "More" menu when space runs out.
- Styles scoped to the editor, customisable with CSS variables.

**For developers**
- Clean HTML or JSON output, `onChange` and other events, and read-only mode.
- `<textarea data-maxi-editor>` needs no JavaScript, and the textarea stays in step both ways, so forms, Livewire's `wire:model` and Alpine's `x-model` just work. There's a [Laravel package](docs/LARAVEL.md) too.
- [React, Vue and Svelte components](docs/FRAMEWORKS.md), with server-side rendering in Next.js, Nuxt and SvelteKit.
- TypeScript types included.
- A plugin API for commands, toolbar items, shortcuts, slash commands and ProseMirror plugins.
- Everything loaded or pasted is sanitized with [DOMPurify](https://github.com/cure53/DOMPurify) (bundled), and the document schema only allows known elements and safe URLs.

## Using the editor in a form

Add `data-maxi-editor` to a `<textarea>` and it becomes an editor, with no JavaScript to write. The textarea is hidden and kept up to date, so the form submits the HTML:

```html
<form method="post">
  <label for="body">Body</label>
  <textarea id="body" name="body" data-maxi-editor required><p>Initial content</p></textarea>
  <button type="submit">Save</button>
</form>
```

- `data-maxi-editor` gives the full toolbar. Use `data-maxi-editor="minimal"` for a smaller one, or JSON for any [option](#configuration): `data-maxi-editor='{"toolbar": ["bold", "italic"], "height": "300px"}'`. The plugins the toolbar needs are added for you.
- The textarea's `<label>`, `placeholder`, `required`, `readonly` and `autofocus` are used. An empty required editor is highlighted and focused when the form is submitted.
- Editors are also created for textareas added later (by Livewire, Alpine, htmx...) and destroyed when they're removed. Each one is available as `textarea.maxiEditor`.
- With a bundler, call `startAutoInit()` from `maxi-editor` once. The CDN build does it for you.

The textarea behaves like an ordinary input for other code: typing fires `input` on it (and `change` when the editor loses focus), and setting `textarea.value` updates the editor. So Alpine's `x-model`, Livewire's `wire:model` and form libraries work as usual:

```html
<div x-data="{ body: '' }">
  <textarea x-model="body" data-maxi-editor></textarea>
</div>
```

You can also create the editor yourself, with `MaxiEditor.set('textarea[name="body"]', { ...options })`.

> Client-side sanitization is not a substitute for server-side validation. Always sanitize submitted HTML on the server too. See [SECURITY.md](SECURITY.md).

## Configuration

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `toolbar` | `string[]` | `['bold', 'italic', 'underline']` | Toolbar items, in order (see below). Related items are grouped automatically; add `'|'` to place separators yourself. |
| `plugins` | `Plugin[]` | `[]` | Plugins to initialize. |
| `content` | `string` | element's HTML | Initial HTML. Defaults to the element's content (or the textarea's value). |
| `height` | `string` | `'200px'` | Height of the editing area, or `'auto'` to grow with the content. |
| `minHeight` / `maxHeight` | `string` | – | Limits for the editing area (useful with `height: 'auto'`). |
| `width` | `string` | – | Editor width. |
| `placeholder` | `string` | `'Start typing...'` | Shown when the editor is empty. |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'light'` | `'auto'` follows the operating system. |
| `accentColor` | `string` | `#4f46e5` | Colour for active buttons, focus rings, links and the caret. |
| `statusBar` | `boolean` | `false` | Show word count, characters and reading time under the editor. |
| `readOnly` | `boolean` | `false` | Start in read-only mode. |
| `autofocus` | `boolean` | `false` | Focus the editor on creation. |
| `spellcheck` | `boolean` | `true` | Browser spell checking. |
| `ariaLabel` | `string` | `'Rich text editor'` | Accessible name of the editing area. |
| `fonts` | `{label, value}[]` | 7 common fonts | Choices in `fontSelector`. |
| `headingLevels` | `number[]` | `[1, 2, 3, 4, 5, 6]` | Heading levels offered in `headingSelector`, the slash menu and Markdown shortcuts. |
| `bubbleMenu` | `boolean \| string[]` | `true` | Floating toolbar on text selection. Pass item names to choose its buttons (default: bold, italic, underline, strikethrough, code, link, text colour, highlight; unavailable ones are skipped). |
| `slashCommands` | `boolean` | `true` | The `/` menu and the "Type / for commands" hint. |
| `markdownShortcuts` | `boolean` | `true` | Markdown-style formatting while typing. |
| `typography` | `boolean` | `true` | `--` becomes an em dash and `...` an ellipsis. |
| `imageResize` | `boolean` | `true` | Resize handle and image toolbar (alt text, sizes, remove) on selected images. |
| `autolink` | `boolean` | `true` | Link URLs as you type them, and link selected text when a URL is pasted over it (`InsertLinkPlugin`). |
| `sanitize` | `boolean` | `true` | Sanitize HTML passed to `setContent()` and pasted HTML. Only an explicit `false` disables it. |
| `sanitizerOptions` | `object` | `{}` | Override `allowedTags`, `allowedAttributes`, `allowedStyles` or pass `domPurifyConfig`. |
| `pasteAsPlainText` | `boolean` | `false` | Strip all formatting from pasted content. |
| `maxHistorySize` | `number` | `100` | Undo steps to keep (old steps are discarded in batches of 20). |
| `keyboardShortcuts` | `boolean` | `true` | Enable the built-in keyboard shortcuts. |
| `customShortcuts` | `object` | `{}` | Extra shortcuts, e.g. `{ 'Mod-Shift-t': 'insertTable' }`. |
| `colorPalette` | `string[]` | built in | Swatches shown by the colour picker. |
| `onChange` | `(editor) => void` | – | Called after every content change. Also `onFocus`, `onBlur` and `onSelectionChange`. |
| `maxImageSize` | `number` | `5242880` | Max image size in bytes (`ImageUploadPlugin`). |
| `allowedImageTypes` | `string[]` | jpeg, png, gif, webp | Accepted MIME types (`ImageUploadPlugin`). |
| `maxImageWidth` / `maxImageHeight` | `number` | `800` / `600` | Larger images are scaled down before embedding (`ImageUploadPlugin`). |
| `uploadImage` | `(file) => Promise<string>` | – | Upload images to your server and return the URL, instead of embedding them as data URLs (`ImageUploadPlugin`). |

### Toolbar items

Built in:

| Group | Items |
| --- | --- |
| History | `undo`, `redo` |
| Block | `headingSelector` (text style dropdown), `fontSelector` |
| Text | `bold`, `italic`, `underline`, `strikethrough`, `code`, `clearFormatting` |
| Alignment | `align` (dropdown), or `justifyLeft`, `justifyCenter`, `justifyRight`, `justifyFull` |
| Lists | `insertUnorderedList`, `insertOrderedList`, `taskList`, `outdent`, `indent` |
| Blocks | `blockquote`, `codeBlock`, `horizontalRule` |
| View | `fullscreen` |

Provided by plugins:

| Toolbar item | Plugin |
| --- | --- |
| `textColor` | `TextColorPlugin` |
| `highlight` | `HighlightPlugin` |
| `backgroundColor` | `BackgroundColorPlugin` (same as highlight; kept for v2 configs) |
| `insertLink` (or `link`) | `InsertLinkPlugin` |
| `removeLink` (or `unlink`) | `RemoveLinkPlugin` |
| `insertTable` (or `table`) | `TablePlugin` |
| `insertImage` (or `image`) | `ImageUploadPlugin` |

Load `TextColorPlugin` and `HighlightPlugin` together to get one picker with Text and Highlight tabs. `StrikeThroughPlugin` does nothing now that `strikethrough` is built in; it is kept so v2 configurations keep working.

## API

| Method | Description |
| --- | --- |
| `MaxiEditor.set(selector, config)` | Creates an editor on the element (or textarea) matching `selector`. |
| `new MaxiEditor(element, config)` | Creates an editor on a DOM element. |
| `getContent()` / `getHTML()` | The content as HTML (`''` when empty). |
| `setContent(html, { addToHistory })` | Replaces the content (sanitized unless `sanitize: false`). Not undoable unless `addToHistory: true`. |
| `getJSON()` / `setJSON(json)` | The document as JSON, for storage or processing. |
| `getText()` | Plain text, blocks separated by blank lines. |
| `isEmpty()` | Whether the document is empty. |
| `getStats()` | `{ characters, charactersWithSpaces, words, paragraphs, sentences, lines, readingTimeMinutes }`. |
| `on(event, fn)` / `off(event, fn)` | Listen for `change`, `focus`, `blur`, `selectionChange`, `notify`, `clickNode` or `destroy`. `on` returns an unsubscribe function. |
| `focus()` / `blur()` / `hasFocus()` | Focus management. |
| `setReadOnly(bool)` / `isReadOnly()` | Toggle editing. |
| `setTheme(theme)` / `setAccentColor(color)` | Change the look at runtime. |
| `toggleFullscreen(on?)` | Enter or leave full screen. |
| `registerCommand(name, handler)` / `executeCommand(name, value?)` | Add and run commands. |
| `registerToolbarItem(name, definition)` | Add a toolbar item (see below). |
| `registerSlashCommand(item)` | Add an entry to the `/` menu (see below). |
| `addShortcut(key, command)` | Add a keyboard shortcut. |
| `notify(message, type?)` | Show a short toast (`'info'`, `'success'` or `'error'`). |
| `announce(message)` | Read a message to screen-reader users without showing anything. |
| `setHeight(value)` / `setWidth(value)` | Resize the editor. |
| `destroy()` | Removes the editor and puts the current HTML back into the original element. |

Properties: `element` (the editable element), `container` (the editor's outer element), `textarea`, `config`, `toolbar`, `history` (`undo()`, `redo()`, `canUndo()`, `canRedo()`, `clear()`), and for advanced use `view`, `state` and `schema` (ProseMirror). Editors created from `data-maxi-editor` are also on their element, as `element.maxiEditor`.

For `data-maxi-editor` markup: `startAutoInit()`, `stopAutoInit()`, `autoInit(root)`, `initElement(element, overrides)`, `configFromElement(element)` and `presets`. The CDN build calls `startAutoInit()` for you.

Every option, command, event and CSS variable is in the [API reference](docs/API.md).

```js
const editor = MaxiEditor.set('#editor', {
  onChange: (editor) => localStorage.setItem('draft', editor.getContent())
});
```

## Writing a plugin

A plugin is any object with a static `init(editor)` method. It can register commands, toolbar items, shortcuts and ProseMirror plugins:

```js
class TimestampPlugin {
  static init(editor) {
    editor.registerCommand('insertTimestamp', () => {
      return editor.run((state, dispatch) => {
        if (dispatch) dispatch(state.tr.insertText(new Date().toLocaleString()));
        return true;
      });
    });

    editor.registerToolbarItem('insertTimestamp', {
      label: 'Insert date and time',
      icon: 'plus',               // one of the built-in icons, or omit for a text button
      group: 'insert',
      command: 'insertTimestamp',
      shortcut: 'Mod-Shift-d'
    });
    editor.addShortcut('Mod-Shift-d', 'insertTimestamp');
  }
}

MaxiEditor.set('#editor', {
  toolbar: ['bold', 'insertTimestamp'],
  plugins: [TimestampPlugin]
});
```

Plugins and apps can add entries to the slash menu too:

```js
editor.registerSlashCommand({
  id: 'signature',
  label: 'Signature',
  hint: 'Insert my email signature',
  icon: 'pencil',
  group: 'Insert',
  keywords: ['sign', 'footer'],
  run: (editor) => editor.executeCommand('insertTimestamp')
});
```

Toolbar item definitions can also provide `isActive(editor)`, `isEnabled(editor)`, a `menu(editor)` that returns dropdown items, or a custom `run(editor, button)`. See `src/ui/toolbarItems.js` for the built-in ones.

## Styling

The editor's styles are scoped to `.maxi-root`, so they don't affect the rest of your page. Customise them with CSS custom properties:

```css
.maxi-root {
  --maxi-accent: #0ea5e9;
  --maxi-radius-lg: 6px;
  --maxi-font: "Inter", system-ui, sans-serif;
  --maxi-font-size: 17px;
  --maxi-content-padding: 24px 32px;
}
```

See the top of `src/maxi-editor.css` for the full list, including the dark-theme colours.

## Accessibility

MaxiEditor aims to meet WCAG 2.1 AA, and every change is checked with [axe](https://github.com/dequelabs/axe-core) in both themes:

- Fully keyboard operable: the toolbar is one tab stop with arrow-key navigation, and Tab never traps focus.
- Screen readers get labels, roles and states, plus announcements such as "Bold on".
- Supports reduced motion and Windows High Contrast.

See [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) for details and what to check when you customise the editor.

## Upgrading from v2

Version 3 replaces the editing engine and the UI. The output HTML, DOM structure, CSS classes and parts of the API have changed: see **Breaking changes** in the [CHANGELOG](CHANGELOG.md). Most v2 configurations keep working, including `Ctrl+Shift+T`-style shortcuts and `StrikeThroughPlugin`.

## Bundle size

The browser build (`dist/maxi-editor.min.js`, every plugin included) is about 120 KB gzipped, most of it ProseMirror. With a bundler, importing from `maxi-editor` lets you leave out plugins you don't use; `TablePlugin` is the largest.

## Development

```bash
npm install
npm run dev       # dev server with live reload (URL printed on startup, usually http://localhost:8080/examples/)
npm test          # unit tests (Jest + jsdom)
npm run test:e2e  # build, then browser and accessibility tests (Playwright + axe)
npm run test:types  # check the TypeScript types
npm run test:frameworks  # the React, Vue and Svelte components in a Vite app (e2e/frameworks)
npm run build     # build dist/
```

The first time you run the browser tests, install Chromium with `npx playwright install chromium`.

The Laravel package (`laravel/`, with `composer.json` at the root) has its own tests:

```bash
composer install
composer test             # PHPUnit: Blade component, uploads trait, asset route
npm run test:livewire     # Livewire, Blade form and Alpine tests in a real browser
composer serve            # the test app at http://127.0.0.1:8000/post
```

The `examples/` folder has:
- `index.html`: a playground with every plugin enabled, theme and read-only switches, live HTML/JSON output and built-in XSS checks.
- `showcase.html`: a realistic document with one-click scenes in both themes, used for the screenshots above.
- `memory.html`: memory and performance tests.
- `forms.html`: forms with `data-maxi-editor` and no JavaScript.

`e2e/frameworks/` is a small Vite app using the React, Vue and Svelte components; `npm run test:frameworks` builds and tests it.

`dist/` is committed so the jsDelivr GitHub CDN can serve it. Run `npm run build` and commit the result when you change `src/`; CI fails if `dist/` is out of date.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report bugs on the [issue tracker](https://github.com/Williamug/maxi-editor/issues) and security issues as described in [SECURITY.md](SECURITY.md).

## License

MaxiEditor is licensed under the [MIT License](LICENSE).
