# MaxiEditor

![GitHub code size in bytes](https://img.shields.io/github/languages/code-size/williamug/maxi-editor)
[![made-with-javascript](https://img.shields.io/badge/Made%20with-JavaScript-1f425f.svg)](https://www.javascript.com)
![GitHub License](https://img.shields.io/github/license/williamug/maxi-editor)

MaxiEditor is a modern, customizable rich text editor for the web. It is built on [ProseMirror](https://prosemirror.net), so editing behaves the same in every browser and the output is clean, predictable HTML.

## Features

- **Modern UI** – grouped toolbar with icons, dropdowns and tooltips; light, dark and system themes; your own accent colour.
- **Responsive toolbar** – items that don't fit move into a "More" menu.
- **Inline popovers** – links, colours and tables are edited in place, not in browser prompts.
- **Floating toolbar** – select text and the most used formatting appears right above it.
- **Slash commands** – type `/` to insert headings, lists, task lists, quotes, code, dividers, tables and images.
- **Markdown shortcuts** – `# `, `- `, `1. `, `[ ] `, `> `, ```` ``` ````, `---`, `**bold**`, `*italic*`, `` `code` ``, `~~strike~~` format as you type; Backspace undoes.
- **Rich content** – headings, quotes, code blocks, nested and task lists, tables with resizable columns, images you can resize and caption with alt text, URLs that link themselves.
- **Plugin architecture** – add only the features you need, or write your own.
- **Security** – everything loaded or pasted is sanitized with [DOMPurify](https://github.com/cure53/DOMPurify) (bundled), and the document schema only allows known elements and safe URLs.
- **Accessible** – audited against WCAG 2.1 AA with axe in both themes on every change; fully keyboard operable, screen-reader announcements, reduced-motion and Windows High Contrast support. See [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) and [docs/KEYBOARD_SHORTCUTS.md](docs/KEYBOARD_SHORTCUTS.md).
- **Developer friendly** – `onChange` events, HTML or JSON output, read-only mode, textarea enhancement for plain forms.

## Installation

### CDN

The UMD build includes the editor, **all built-in plugins**, DOMPurify and the stylesheet. Replace `{version}` with a [release tag](https://github.com/Williamug/maxi-editor/tags), such as `v3.0.0`:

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

Point the editor at a `<textarea>` and it will enhance it: the textarea is hidden and kept up to date, so the form submits the HTML with no extra code.

```html
<form method="post">
  <textarea name="body"><p>Initial content</p></textarea>
  <button type="submit">Save</button>
</form>

<script>
  MaxiEditor.set('textarea[name="body"]', { toolbar: ['bold', 'italic', 'insertLink'], plugins: [MaxiEditor.InsertLinkPlugin] });
</script>
```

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
| `headingLevels` | `number[]` | `[1, 2, 3, 4, 5, 6]` | Heading levels offered in `headingSelector`. |
| `sanitize` | `boolean` | `true` | Sanitize HTML passed to `setContent()` and pasted HTML. Only an explicit `false` disables it. |
| `sanitizerOptions` | `object` | `{}` | Override `allowedTags`, `allowedAttributes`, `allowedStyles` or pass `domPurifyConfig`. |
| `pasteAsPlainText` | `boolean` | `false` | Strip all formatting from pasted content. |
| `maxHistorySize` | `number` | `100` | Undo steps to keep (old steps are discarded in batches of 20). |
| `keyboardShortcuts` | `boolean` | `true` | Enable the built-in keyboard shortcuts. |
| `customShortcuts` | `object` | `{}` | Extra shortcuts, e.g. `{ 'Mod-Shift-t': 'insertTable' }`. |
| `colorPalette` | `string[]` | built in | Swatches shown by the colour picker. |
| `bubbleMenu` | `boolean \| string[]` | `true` | Floating toolbar on text selection. Pass item names to choose its buttons (default: bold, italic, underline, strikethrough, code, link, text colour, highlight; unavailable ones are skipped). |
| `slashCommands` | `boolean` | `true` | The `/` menu and the "Type / for commands" hint. |
| `markdownShortcuts` | `boolean` | `true` | Markdown-style formatting while typing. |
| `typography` | `boolean` | `true` | `--` becomes an em dash and `...` an ellipsis. |
| `imageResize` | `boolean` | `true` | Resize handle and image toolbar (alt text, sizes, remove) on selected images. |
| `autolink` | `boolean` | `true` | Link URLs as you type them, and link selected text when a URL is pasted over it (`InsertLinkPlugin`). |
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
| `on(event, fn)` / `off(event, fn)` | Listen for `change`, `focus`, `blur`, `selectionChange` or `destroy`. `on` returns an unsubscribe function. |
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

Properties: `element` (the editable element), `container` (the editor's outer element), `config`, `toolbar`, `history` (`undo()`, `redo()`, `canUndo()`, `canRedo()`, `clear()`), and for advanced use `view`, `state` and `schema` (ProseMirror).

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

## Bundle size

The browser build (`dist/maxi-editor.min.js`, every plugin included) is about 120 KB gzipped, most of it ProseMirror. With a bundler, importing from `@williamug/maxi-editor` lets you leave out plugins you don't use; `TablePlugin` is the largest.

## Development

```bash
npm install
npm run dev     # dev server with live reload (URL printed on startup, usually http://localhost:8080/examples/)
npm test          # unit tests (Jest + jsdom)
npm run test:e2e  # build, then browser and accessibility tests (Playwright + axe)
npm run build     # build dist/
```

The first time you run the browser tests, install Chromium with `npx playwright install chromium`.

`examples/showcase.html` shows the editor with a realistic document and one-click scenes (floating toolbar, slash menu, colours, links, images, tables, task lists) in both themes; it is the page used for the README screenshots. The `examples/` folder also has a playground with every plugin enabled, theme and read-only switches, live HTML/JSON output and built-in XSS checks, plus a memory/performance test page.

`dist/` is committed so the jsDelivr GitHub CDN can serve it. Run `npm run build` and commit the result when you change `src/`; CI fails if `dist/` is out of date.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Report bugs on the [issue tracker](https://github.com/Williamug/maxi-editor/issues) and security issues as described in [SECURITY.md](SECURITY.md).

## License

MaxiEditor is licensed under the [MIT License](LICENSE).
