---
name: maxi-editor
description: "Use when adding, configuring, extending or debugging the MaxiEditor rich text editor (npm package maxi-editor, MaxiEditor.set(), data-maxi-editor, the CDN build) in plain HTML or JavaScript: forms, toolbars and presets, themes, image uploads, plugins and custom buttons, reading or saving the HTML, and showing saved content safely. For Laravel, Blade or Livewire use maxi-editor-laravel; for the React, Vue or Svelte components use maxi-editor-frameworks."
license: MIT
metadata:
  author: Williamug
---

# MaxiEditor (HTML and JavaScript)

MaxiEditor is a rich text editor built on ProseMirror. It outputs clean HTML, sanitizes everything loaded or pasted with DOMPurify, and keeps a textarea in step both ways, so forms, Livewire's `wire:model` and Alpine's `x-model` work without glue code. This skill covers version 3.

Full guides: https://github.com/Williamug/maxi-editor/tree/main/docs (`HOW_TO.md` answers most "how do I" questions; `API.md` lists every option, method, command and event). In a project that installs the npm package, they are also in `node_modules/maxi-editor/docs/`.

## Adding the editor

**No build step (CDN).** The CDN build includes every plugin and turns every `[data-maxi-editor]` element into an editor, including ones added later:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.css">
<script src="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.js" defer></script>

<form method="post">
  <label for="body">Body</label>
  <textarea id="body" name="body" data-maxi-editor required></textarea>
  <button>Save</button>
</form>
```

The textarea is hidden and always holds the HTML, so the form submits it. Its `<label>`, `placeholder`, `required`, `readonly`, `disabled` and `autofocus` are used.

**With a bundler:**

```js
import { startAutoInit } from 'maxi-editor';
import 'maxi-editor/style.css';

startAutoInit(); // for data-maxi-editor markup; the CDN build does this itself
```

**From code:**

```js
import MaxiEditor from 'maxi-editor';
import { TextColorPlugin, HighlightPlugin, InsertLinkPlugin, TablePlugin, ImageUploadPlugin } from 'maxi-editor/plugins';
import 'maxi-editor/style.css';

const editor = MaxiEditor.set('#editor', {
  toolbar: ['undo', 'redo', 'headingSelector', 'bold', 'italic', 'underline', 'textColor', 'highlight',
            'insertUnorderedList', 'insertOrderedList', 'taskList', 'insertLink', 'insertImage', 'insertTable'],
  plugins: [TextColorPlugin, HighlightPlugin, InsertLinkPlugin, TablePlugin, ImageUploadPlugin],
  height: '400px',
  placeholder: 'Write…',
  onChange: (editor) => console.log(editor.getContent())
});
```

## Rules that are easy to get wrong

- **`MaxiEditor.set()` and `new MaxiEditor()` add no plugins and no preset.** The default toolbar is bold, italic and underline. Toolbar items `textColor`, `highlight`, `insertLink`, `insertTable` and `insertImage` need their plugin in `plugins`, or the button doesn't appear. Markup editors (`data-maxi-editor`) and the framework components add these plugins for you.
- **`data-maxi-editor` values:** empty means the `full` preset; `"minimal"` the minimal preset; JSON options start from the editor's defaults, **not** a preset, unless they say so: `data-maxi-editor='{"preset": "full", "theme": "class"}'`.
- **Functions can't go in `data-maxi-editor`** (it's JSON): `onChange`, `uploadImage` and `plugins` need code. Use `textarea.maxiEditor` or the `maxi:init` event (below), or a custom preset.
- **Don't create a second editor** with `MaxiEditor.set()` on an element that has `data-maxi-editor`.
- **An empty editor gives `''`**, not `<p></p>`.
- **Always sanitize the HTML on the server** before storing or showing it. The browser-side sanitizing doesn't protect you from requests sent straight to your server.

## Presets

| Preset | Toolbar | Height |
| --- | --- | --- |
| `full` | undo, redo, headingSelector, bold, italic, underline, strikethrough, code, textColor, highlight, align, insertUnorderedList, insertOrderedList, taskList, insertLink, insertImage, insertTable | 300px |
| `minimal` | bold, italic, underline, insertLink, insertUnorderedList, insertOrderedList | 200px |

`import { presets } from 'maxi-editor'` gives these objects. Add your own before `startAutoInit()` and name it in markup: `presets.blog = { ...presets.full, toolbar: [...presets.full.toolbar, 'myItem'], plugins: [MyPlugin] }`, then `data-maxi-editor="blog"`. This is the only way to give markup editors custom buttons or an `uploadImage` function, and it needs the bundler route (the CDN build creates editors as soon as it loads).

## Options people ask for

| Want | Option |
| --- | --- |
| Theme | `theme`: `'light'` (default), `'dark'`, `'auto'` (operating system), `'class'` (a `dark` class on `<html>`: Tailwind's class-based dark mode and most dark mode switches) |
| Height | `height: '400px'`, or `'auto'` with `minHeight` / `maxHeight` |
| Width | `width`, or style the outer element |
| Accent colour | `accentColor: '#e11d48'`, or CSS `.maxi-root { --maxi-accent: #e11d48 }` |
| Word count | `statusBar: true` |
| Read-only | `readOnly: true`, or `editor.setReadOnly(true)` |
| No toolbar | `toolbar: []` |
| Floating toolbar | `bubbleMenu: false`, or a list of its buttons |
| No `/` menu / Markdown shortcuts | `slashCommands: false`, `markdownShortcuts: false` |
| Heading levels | `headingLevels: [2, 3]` |
| Plain-text paste | `pasteAsPlainText: true` |
| Shortcuts | `customShortcuts: { 'Mod-Shift-t': 'insertTable' }` |
| Image limits | `maxImageSize` (bytes), `allowedImageTypes`, `maxImageWidth`, `maxImageHeight` |

Toolbar items: `undo`, `redo`, `headingSelector`, `fontSelector`, `bold`, `italic`, `underline`, `strikethrough`, `code`, `clearFormatting`, `align` (or `justifyLeft`…), `insertUnorderedList`, `insertOrderedList`, `taskList`, `outdent`, `indent`, `blockquote`, `codeBlock`, `horizontalRule`, `fullscreen`, and from plugins `textColor`, `highlight`, `insertLink`, `removeLink`, `insertTable`, `insertImage`. `'|'` adds a separator.

## Working with an editor

- Markup editors: `document.getElementById('body').maxiEditor`, or `document.addEventListener('maxi:init', (e) => e.detail.editor)` added before the editor script runs.
- Content: `getContent()` (HTML), `setContent(html)`, `getText()`, `getJSON()` / `setJSON()`, `isEmpty()`, `getStats()`.
- Events: `editor.on('change' | 'focus' | 'blur' | 'selectionChange', fn)` returns an unsubscribe function. A markup editor's textarea also fires `input` while typing and `change` on blur; setting `textarea.value` updates the editor.
- Commands: `editor.executeCommand('heading2')`, `'setLink'` with a URL, `'setTextColor'` with a colour, `'insertTable'`… (see `API.md#commands`).
- Look: `setTheme()`, `setAccentColor()`, `setHeight()`, `setWidth()`, `toggleFullscreen()`.
- Clean-up: `destroy()` puts the HTML back into the original element. Markup editors are destroyed automatically when their element is removed.

## Image uploads

Without `uploadImage`, images are embedded as (shrunk) data URLs. To store files:

```js
MaxiEditor.set('#editor', {
  toolbar: ['bold', 'insertImage'],
  plugins: [ImageUploadPlugin],
  uploadImage: async (file) => {
    const data = new FormData();
    data.append('image', file);
    const response = await fetch('/images', { method: 'POST', body: data });
    if (!response.ok) throw Object.assign(new Error('Upload failed'), { userMessage: 'The image could not be uploaded.' });
    return (await response.json()).url;
  }
});
```

`error.userMessage` is shown to the user. Validate type and size on the server too.

## Custom buttons, slash entries and shortcuts

A toolbar button comes from a plugin: an object with a static `init(editor)` that registers a command and a toolbar item.

```js
class TimestampPlugin {
  static init(editor) {
    editor.registerCommand('insertTimestamp', () =>
      editor.run((state, dispatch) => {
        if (dispatch) dispatch(state.tr.insertText(new Date().toLocaleString()));
        return true;
      })
    );
    editor.registerToolbarItem('insertTimestamp', { label: 'Insert date and time', icon: 'plus', command: 'insertTimestamp' });
  }
}

MaxiEditor.set('#editor', { toolbar: ['bold', 'insertTimestamp'], plugins: [TimestampPlugin] });
```

Toolbar items are read when the editor is created, so register them through `plugins` (or a preset), not afterwards. Slash menu entries (`editor.registerSlashCommand({ id, label, hint, icon, keywords, run })`) and shortcuts (`editor.addShortcut('Mod-Shift-d', 'insertTimestamp')`) can be added at any time, for example in a `maxi:init` listener.

## Showing saved content

```html
<article class="maxi-root maxi-content"><!-- saved, server-sanitized HTML --></article>
```

The stylesheet must be on the page. Add `data-maxi-theme="dark"` for dark colours.

## Sanitizing on the server

Allow only what the editor produces: `p h1-h6 strong em u s code br span mark blockquote pre hr ul ol li a img table tbody tr th td`; attributes `style` (only `color`, `background-color`, `font-family`, `text-align`, `margin-left`), `ul[data-type]`, `ol[start]`, `li[data-checked]`, `a[href|title|target|rel]`, `img[src|alt|title|width]`, `th/td[colspan|rowspan]`; URL schemes `http`, `https`, `mailto`, `tel` (plus `data:` for images only if you keep embedded images). Use DOMPurify (with jsdom on Node), sanitize-html, bleach or HTMLPurifier. Details: `docs/FORMS.md#accepting-html-on-the-server`.

## Troubleshooting

- **A plain textarea, no editor:** the script didn't load, or (with a bundler) `startAutoInit()` wasn't called. Check the console.
- **A button is missing:** with `MaxiEditor.set()`, its plugin isn't in `plugins`; in JSON markup, the JSON has a `toolbar` without that item, or no `"preset"`.
- **Small toolbar in markup:** JSON options without `"preset": "full"`.
- **Dark page, light editor:** `theme` is `'light'` by default; use `'auto'` or `'class'`.
- **Saved content looks different:** wrap it in `class="maxi-root maxi-content"`, and make the server sanitizer keep the `style` attributes listed above.
