# MaxiEditor v2

![GitHub code size in bytes](https://img.shields.io/github/languages/code-size/williamug/maxi-editor)
[![made-with-javascript](https://img.shields.io/badge/Made%20with-JavaScript-1f425f.svg)](https://www.javascript.com)
![GitHub License](https://img.shields.io/github/license/williamug/maxi-editor)

MaxiEditor is a lightweight, modular and customizable rich text editor for the web, with a plugin architecture and built-in XSS protection.

## Features

- **Plugin architecture** – add only the features you need.
- **Security** – content is sanitized with [DOMPurify](https://github.com/cure53/DOMPurify) (bundled) on `setContent()` and paste.
- **Keyboard shortcuts** – see [docs/KEYBOARD_SHORTCUTS.md](docs/KEYBOARD_SHORTCUTS.md).
- **Accessible toolbar** – ARIA roles and arrow-key navigation.
- **Content statistics** – word, character and reading-time counts via `getStats()`.

## Installation

### CDN

The UMD build includes the editor, **all built-in plugins**, DOMPurify and the stylesheet. Replace `{version}` with a [release tag](https://github.com/Williamug/maxi-editor/tags):

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/Williamug/maxi-editor@{version}/dist/maxi-editor.min.css">
<script src="https://cdn.jsdelivr.net/gh/Williamug/maxi-editor@{version}/dist/maxi-editor.min.js"></script>
```

With the CDN build, plugins are available as properties of the global `MaxiEditor`:

```html
<div id="editor"></div>
<script>
  const { HighlightPlugin, InsertLinkPlugin } = MaxiEditor;

  const editor = MaxiEditor.set('#editor', {
    toolbar: ['bold', 'italic', 'underline', 'highlight', 'insertLink'],
    plugins: [HighlightPlugin, InsertLinkPlugin]
  });
</script>
```

### npm (GitHub Packages)

The package is published to GitHub Packages as `@williamug/maxi-editor`. Tell npm where to find the scope by adding this to an `.npmrc` file in your project (GitHub Packages requires a [personal access token](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-npm-registry#authenticating-to-github-packages) with `read:packages`, even for public packages):

```
@williamug:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Then install:

```bash
npm install @williamug/maxi-editor
```

```js
import MaxiEditor from '@williamug/maxi-editor';
import { HighlightPlugin, InsertLinkPlugin } from '@williamug/maxi-editor/plugins';
import '@williamug/maxi-editor/style.css';

const editor = MaxiEditor.set('#editor', {
  toolbar: ['bold', 'italic', 'underline', 'highlight', 'insertLink'],
  plugins: [HighlightPlugin, InsertLinkPlugin],
  height: '400px',
  placeholder: 'Enter your description here...'
});
```

Toolbar icons use [Bootstrap Icons](https://icons.getbootstrap.com/), which the editor loads from jsDelivr automatically.

## Using the editor in a form

```html
<form id="post-form">
  <textarea id="body" name="body" hidden></textarea>
  <div id="editor"></div>
  <button type="submit">Save</button>
</form>

<script>
  const editor = MaxiEditor.set('#editor', { toolbar: ['bold', 'italic', 'insertLink'] });

  document.getElementById('post-form').addEventListener('submit', () => {
    document.getElementById('body').value = editor.getContent();
  });
</script>
```

> Client-side sanitization is not a substitute for server-side validation. Always sanitize submitted HTML on the server too. See [SECURITY.md](SECURITY.md).

## Configuration

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| `toolbar` | `string[]` | `['bold', 'italic', 'underline']` | Toolbar items, in order (see below). |
| `plugins` | `Plugin[]` | `[]` | Plugins to initialize. |
| `height` | `string` | `'200px'` | Editor height. |
| `width` | `string` | `'auto'` | Editor width. |
| `placeholder` | `string` | `'Start typing...'` | Text shown when the editor is empty. |
| `sanitize` | `boolean` | `true` | Sanitize HTML passed to `setContent()` and pasted HTML. Only an explicit `false` disables it. |
| `sanitizerOptions` | `object` | `{}` | Override `allowedTags`, `allowedAttributes`, `allowedStyles` or pass `domPurifyConfig`. |
| `pasteAsPlainText` | `boolean` | `false` | Strip all formatting from pasted content. |
| `handlePaste` | `boolean` | `true` | Set to `false` to use the browser's native paste. |
| `maxHistorySize` | `number` | `100` | Undo/redo stack limit. |
| `keyboardShortcuts` | `boolean` | `true` | Enable built-in keyboard shortcuts. |
| `customShortcuts` | `object` | `{}` | Extra shortcuts, e.g. `{ 'Ctrl+Shift+T': 'insertTable' }`. |
| `colorPalette` | `string[]` | 20 colours | Swatches shown by the colour pickers. |
| `maxImageSize` | `number` | `5242880` | Max upload size in bytes (`ImageUploadPlugin`). |
| `allowedImageTypes` | `string[]` | jpeg, png, gif, webp | Accepted MIME types (`ImageUploadPlugin`). |
| `maxImageWidth` / `maxImageHeight` | `number` | `800` / `600` | Images larger than this are resized (`ImageUploadPlugin`). |

### Toolbar items

Built in: `headingSelector`, `fontSelector`, `bold`, `italic`, `underline`, `strikethrough`, `justifyLeft`, `justifyCenter`, `justifyRight`, `insertUnorderedList`, `insertOrderedList`, `indent`, `outdent`, `undo`, `redo`.

Provided by plugins:

| Toolbar item | Plugin |
| --- | --- |
| `highlight` | `HighlightPlugin` |
| `textColor` | `TextColorPlugin` |
| `backgroundColor` | `BackgroundColorPlugin` |
| `insertLink` | `InsertLinkPlugin` |
| `removeLink` | `RemoveLinkPlugin` |
| `insertTable` (or `table`) | `TablePlugin` |
| `insertImage` (or `image`) | `ImageUploadPlugin` |

`StrikeThroughPlugin` is kept for backwards compatibility; `strikethrough` is now built in.

## API

| Method | Description |
| --- | --- |
| `MaxiEditor.set(selector, config)` | Creates an editor on the element matching `selector`. |
| `new MaxiEditor(element, config)` | Creates an editor on a DOM element. |
| `getContent()` | Returns the editor HTML. |
| `setContent(html)` | Replaces the content (sanitized unless `sanitize: false`). |
| `getStats()` | Returns `{ characters, charactersWithSpaces, words, paragraphs, sentences, lines, readingTimeMinutes }`. |
| `registerCommand(name, handler)` | Registers a command. |
| `executeCommand(name, value?)` | Runs a registered command. |
| `setHeight(value)` / `setWidth(value)` | Resizes the editor. |
| `destroy()` | Removes the toolbar and all event listeners. |

Properties: `element` (the editable element), `config`, `toolbar`, `history`, `commandRegistry`.

To react to edits, listen for the native `input` event:

```js
editor.element.addEventListener('input', () => {
  console.log(editor.getContent());
});
```

## Writing a plugin

A plugin is any object with a static `init(editor)` method:

```js
class ClearFormattingPlugin {
  static init(editor) {
    editor.registerCommand('clearFormatting', () => {
      document.execCommand('removeFormat');
    });
  }
}

MaxiEditor.set('#editor', {
  toolbar: ['bold', 'clearFormatting'],
  plugins: [ClearFormattingPlugin]
});
```

If you insert HTML that contains user-provided values, escape them with `escapeHTML` (exported from the package and available as `MaxiEditor.escapeHTML`).

## Styling

Override the default styles with your own CSS:

```css
.maxi-editor { border-radius: 8px; }
.maxi-toolbar { background: #f4f4f4; }
```

## Development

```bash
npm install
npm run dev     # dev server with live reload (URL printed on startup, usually http://localhost:8080/examples/)
npm test        # run the test suite
npm run build   # build dist/
```

The `examples/` folder has a playground with every plugin enabled, built-in XSS checks, and a memory/performance test page.

`dist/` is committed so the jsDelivr GitHub CDN can serve it. Run `npm run build` and commit the result when you change `src/`; CI fails if `dist/` is out of date.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report bugs on the [issue tracker](https://github.com/Williamug/maxi-editor/issues) and security issues as described in [SECURITY.md](SECURITY.md).

## License

MaxiEditor is licensed under the [MIT License](LICENSE).
