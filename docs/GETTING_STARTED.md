# Getting started

This guide takes you from nothing to a working editor whose content is saved and shown again. It takes about five minutes.

- [1. Add MaxiEditor to your page](#1-add-maxieditor-to-your-page)
- [2. Create an editor](#2-create-an-editor)
- [3. Save the content](#3-save-the-content)
- [4. Edit saved content](#4-edit-saved-content)
- [5. Show saved content](#5-show-saved-content)
- [6. Choose the toolbar and look](#6-choose-the-toolbar-and-look)
- [Using it with a JavaScript framework](#using-it-with-a-javascript-framework)
- [Where next](#where-next)

## 1. Add MaxiEditor to your page

Pick one:

**From a CDN**, with nothing to install. The script includes every plugin and DOMPurify:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.css">
<script src="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.js" defer></script>
```

`@3` gets the latest 3.x release. Pin an exact version, such as `@3.0.0`, if you'd rather update on your own schedule.

**From npm**, with a bundler (Vite, webpack, esbuild…):

```bash
npm install maxi-editor
```

```js
import { startAutoInit } from 'maxi-editor';
import 'maxi-editor/style.css';

startAutoInit();
```

**In Laravel**, with Composer: follow the [Laravel and Livewire guide](LARAVEL.md) instead. It covers everything on this page for Blade and Livewire.

## 2. Create an editor

Add `data-maxi-editor` to a textarea:

```html
<label for="body">Body</label>
<textarea id="body" name="body" data-maxi-editor></textarea>
```

That's the whole setup. The textarea turns into an editor with the full toolbar, and its label becomes the editor's accessible name.

If you prefer to create it from JavaScript, or you need options that can't be written in HTML (such as functions):

```js
const editor = MaxiEditor.set('#body', {
  toolbar: ['bold', 'italic', 'insertLink'],
  plugins: [MaxiEditor.InsertLinkPlugin],
  onChange: (editor) => console.log(editor.getContent())
});
```

With npm, import `MaxiEditor` and the plugins: `import MaxiEditor, { InsertLinkPlugin } from 'maxi-editor'`.

## 3. Save the content

**In a form**, there's nothing to do: the textarea always holds the editor's HTML, so the form submits it like any other field.

```html
<form method="post" action="/posts">
  <label for="body">Body</label>
  <textarea id="body" name="body" data-maxi-editor required></textarea>
  <button>Publish</button>
</form>
```

`required` works too. An empty editor is highlighted and focused, and the browser's message is shown.

**With JavaScript**, read the HTML with `getContent()`:

```js
const editor = document.getElementById('body').maxiEditor; // or the value returned by MaxiEditor.set()

await fetch('/posts', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ body: editor.getContent() })
});
```

**To save as the user types** (autosave), listen for changes and wait for a pause:

```js
let timer;
editor.on('change', () => {
  clearTimeout(timer);
  timer = setTimeout(() => save(editor.getContent()), 1000);
});
```

`getContent()` returns `''` for an empty editor, so `required` checks on the server work as expected. `getJSON()` and `getText()` give the content as JSON or plain text.

**Always sanitize the HTML on your server** before you store or show it. Anyone can send any HTML to your server without using the editor. See [Accepting HTML on the server](FORMS.md#accepting-html-on-the-server).

## 4. Edit saved content

Put the saved HTML inside the textarea, **escaped** like any text in a textarea, so that a `</textarea>` in the content can't end the element early:

```html
<textarea name="body" data-maxi-editor>&lt;p&gt;Saved &lt;strong&gt;content&lt;/strong&gt;&lt;/p&gt;</textarea>
```

Template engines do this for you: `{{ $post->body }}` in Blade, `{{ post.body }}` in Twig or Jinja, `<%= post.body %>` in Rails, `{{ .Body }}` in Go templates.

From JavaScript, use `editor.setContent(html)`, or set `textarea.value = html`, which updates the editor.

## 5. Show saved content

Wrap the (server-sanitized) HTML in the editor's content classes, so it looks the same as in the editor:

```html
<article class="maxi-root maxi-content">
  <!-- the saved HTML -->
</article>
```

Add `data-maxi-theme="dark"` for dark colours, and `style="--maxi-content-padding: 0"` if you don't want the padding.

## 6. Choose the toolbar and look

Use a preset:

```html
<textarea name="body" data-maxi-editor="minimal"></textarea>
```

`full` (the default) has headings, formatting, colours, alignment, lists, links, images and tables. `minimal` has bold, italic, underline, links and lists.

Or list the [toolbar items](API.md#toolbar-items) and any other [options](API.md#options) as JSON. The plugins the toolbar needs are loaded for you:

```html
<textarea name="body" data-maxi-editor='{
  "toolbar": ["headingSelector", "bold", "italic", "insertLink", "insertUnorderedList", "insertImage"],
  "theme": "auto",
  "accentColor": "#0ea5e9",
  "height": "auto",
  "minHeight": "200px",
  "statusBar": true
}'></textarea>
```

To change fonts, colours, spacing or corner radius, see [Styling](API.md#styling).

Whatever the toolbar, every editor has the floating toolbar on selected text, the `/` menu, Markdown shortcuts (`# `, `- `, `**bold**`…) and [keyboard shortcuts](KEYBOARD_SHORTCUTS.md). Each can be turned off with an option.

## Using it with a JavaScript framework

Dedicated React, Vue and Svelte components are planned. Until then, the editor works in any framework that lets you run code when an element appears and disappears:

1. Render an empty element that the framework doesn't otherwise touch, such as a `<div>` with no children.
2. When it mounts, create the editor: `const editor = MaxiEditor.set(element, { content: initialHtml, onChange: (e) => setValue(e.getContent()) })`.
3. When the value changes from outside, call `editor.setContent(html, { emitChange: false })` if it differs from `editor.getContent()`.
4. When it unmounts, call `editor.destroy()`.

The editor is safe to import during server-side rendering, but it can only be created in the browser.

## Where next

- [Forms](FORMS.md): forms with no JavaScript, validation, Alpine, uploading images to your server, and accepting HTML on the server.
- [Laravel and Livewire](LARAVEL.md).
- [API reference](API.md): every option, method, event and command.
- [Keyboard shortcuts](KEYBOARD_SHORTCUTS.md) and [Accessibility](ACCESSIBILITY.md).
