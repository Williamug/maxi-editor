# How do I…?

Short answers to common questions, for every way of using MaxiEditor: the Laravel Blade component, `data-maxi-editor` markup, the React, Vue and Svelte components, and plain JavaScript. For the full lists, see the [API reference](API.md).

- [Pass options](#pass-options)
- [Get the editor in my code](#get-the-editor-in-my-code)
- **Look:** [theme](#switch-between-light-and-dark) · [follow my app's dark mode](#follow-my-apps-dark-mode) · [accent colour](#change-the-accent-colour) · [fonts and spacing](#change-fonts-sizes-and-spacing) · [height and width](#set-the-height-and-width)
- **Toolbar:** [choose the buttons](#choose-the-toolbar-buttons) · [hide the toolbar](#hide-the-toolbar) · [floating toolbar](#change-or-turn-off-the-floating-toolbar) · [slash menu and Markdown shortcuts](#turn-off-the-slash-menu-or-markdown-shortcuts) · [heading levels](#limit-the-heading-levels) · [fonts menu](#offer-a-fonts-menu)
- **Content:** [starting content](#set-the-starting-content) · [read and change it](#read-change-or-clear-the-content) · [react to changes](#react-to-changes) · [word count](#show-a-word-count) · [read-only](#make-it-read-only) · [placeholder and label](#set-the-placeholder-and-label) · [required](#make-it-required) · [paste as plain text](#paste-as-plain-text)
- **Images:** [upload to my server](#upload-images-to-my-server) · [limit size and types](#limit-image-size-and-types) · [no images](#remove-images)
- **Extending:** [my own toolbar button](#add-my-own-toolbar-button) · [slash menu entry](#add-a-slash-menu-entry) · [keyboard shortcut](#add-a-keyboard-shortcut)
- **Output:** [show saved content](#show-saved-content) · [keep it safe](#keep-the-html-safe)

## Pass options

Every [option](API.md#options) has the same name everywhere. Only the way you write it changes. Here are `height` and `statusBar` in each:

| You use | You write |
| --- | --- |
| Blade (Laravel) | `<x-maxi-editor wire:model="body" height="400px" :config="['statusBar' => true]" />` |
| HTML markup | `<textarea name="body" data-maxi-editor='{"preset": "full", "height": "400px", "statusBar": true}'></textarea>` |
| React | `<MaxiEditor value={body} onChange={setBody} height="400px" statusBar />` |
| Vue | `<MaxiEditor v-model="body" height="400px" status-bar />` |
| Svelte 5 | `<MaxiEditor bind:value={body} height="400px" statusBar />` |
| JavaScript | `MaxiEditor.set('#editor', { height: '400px', statusBar: true })` |

In HTML markup, JSON options start from the editor's defaults (a bold, italic and underline toolbar). Add `"preset": "full"` (or `"minimal"`) to start from a preset, as above. In Blade and the components, the `full` preset is the starting point unless you name another.

In Blade:
- `preset`, `toolbar`, `height` and `theme` are attributes of their own. Everything else goes in `:config`, as a PHP array.
- The `:` in front means the value is PHP (an array, a variable, `true`). Without it, it's a string.
- `placeholder`, `required`, `readonly`, `disabled`, `autofocus`, `id` and `name` work as on a textarea.
- Defaults for every editor in your app go in `config/maxi-editor.php` (see [Laravel options](LARAVEL.md#options)).

**Options that are functions** (`onChange`, `uploadImage`, `plugins`) can't be written in Blade or in `data-maxi-editor`, because those are text. For those, see [Get the editor in my code](#get-the-editor-in-my-code), [Upload images](#upload-images-to-my-server) and [Add my own toolbar button](#add-my-own-toolbar-button).

## Get the editor in my code

To call [methods](API.md#methods) such as `focus()`, `getContent()` or `executeCommand()`:

| You use | The editor is |
| --- | --- |
| Blade or HTML markup | `document.getElementById('body').maxiEditor`: the textarea's `maxiEditor` property. Give the component an `id`. |
| Every editor created from markup | `document.addEventListener('maxi:init', (event) => { const editor = event.detail.editor; })`. Add the listener before the editor script runs, for example in an inline `<script>` in the `<head>`. |
| React | `const editor = useRef(null)`, `<MaxiEditor ref={editor} />`, then `editor.current` |
| Vue | `const editorRef = ref(null)`, `<MaxiEditor ref="editorRef" />`, then `editorRef.value.editor` |
| Svelte 5 | `let editor = $state(null)`, `<MaxiEditor bind:editor />` |
| JavaScript | The return value of `MaxiEditor.set()` |

In Blade, for example a button that focuses the editor:

```blade
<x-maxi-editor id="body" wire:model="body" />
<button type="button" onclick="document.getElementById('body').maxiEditor.focus()">Write</button>
```

## Switch between light and dark

| `theme` | The editor is |
| --- | --- |
| `'light'` (the default) | Light |
| `'dark'` | Dark |
| `'auto'` | Whatever the operating system is set to |
| `'class'` | Dark when `<html>` has a `dark` class, as set by Tailwind's class-based dark mode and the Laravel starter kits' Flux appearance switcher |

`'auto'` and `'class'` update the editor when the setting or the class changes.

```blade
<x-maxi-editor wire:model="body" theme="dark" />
```

```jsx
<MaxiEditor value={body} onChange={setBody} theme="dark" />
```

In Laravel, set a default for every editor in `config/maxi-editor.php`: `'config' => ['theme' => 'class']`. In the components, changing `theme` updates the editor in place. In code: `editor.setTheme('dark')`.

## Follow my app's dark mode

`theme="auto"` follows the **operating system**. If your app has its own dark mode switch, the editor must follow your app instead.

**If your app puts a `dark` class on `<html>`** (Tailwind's class-based dark mode, Flux in the Laravel starter kits, and most dark mode switches), use `theme="class"`:

```blade
<x-maxi-editor wire:model="body" theme="class" />
```

```html
<textarea name="body" data-maxi-editor='{"preset": "full", "theme": "class"}'></textarea>
```

**In React, Vue or Svelte**, `theme="class"` works too, or pass your app's state: `theme={isDark ? 'dark' : 'light'}`.

**If your app marks dark mode another way**, such as `data-theme="dark"`, set the theme yourself when it changes. For editors created from markup:

```html
<script>
  (() => {
    const theme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    document.addEventListener('maxi:init', (event) => event.detail.editor.setTheme(theme()));
    new MutationObserver(() => {
      document.querySelectorAll('[data-maxi-editor]').forEach((el) => el.maxiEditor?.setTheme(theme()));
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  })();
</script>
```

## Change the accent colour

The accent colours active buttons, focus rings, links and the caret. It's indigo (`#4f46e5`) by default.

```blade
<x-maxi-editor wire:model="body" :config="['accentColor' => '#e11d48']" />
```

```jsx
<MaxiEditor value={body} onChange={setBody} accentColor="#e11d48" />
```

In code: `editor.setAccentColor('#e11d48')`. For every editor, set the CSS variable instead: `.maxi-root { --maxi-accent: #e11d48; }`.

## Change fonts, sizes and spacing

Use CSS variables, in your own stylesheet:

```css
.maxi-root {
  --maxi-font: "Inter", system-ui, sans-serif;
  --maxi-font-size: 17px;
  --maxi-content-padding: 24px 32px;
  --maxi-radius-lg: 6px;
}
```

The [Styling](API.md#styling) section of the API reference lists every variable, including the dark theme's colours.

## Set the height and width

| You want | Option |
| --- | --- |
| A fixed height (scrolls inside) | `height: '400px'` |
| Grow with the content | `height: 'auto'` |
| Grow, but within limits | `height: 'auto'`, `minHeight: '200px'`, `maxHeight: '600px'` |
| A width | `width: '700px'`, or style the outer element |

The `full` preset is 300px high and `minimal` 200px.

```blade
<x-maxi-editor wire:model="body" height="auto" :config="['minHeight' => '200px', 'maxHeight' => '600px']" class="max-w-3xl" />
```

In Blade, `class` and `style` go on the editor's outer element, so Tailwind classes like `max-w-3xl` set its width.

## Choose the toolbar buttons

Start from a **preset**:

| Preset | Buttons | Height |
| --- | --- | --- |
| `full` (the default) | undo, redo, text style, bold, italic, underline, strikethrough, code, text colour, highlight, alignment, bulleted, numbered and task lists, link, image, table | 300px |
| `minimal` | bold, italic, underline, link, bulleted and numbered lists | 200px |

```blade
<x-maxi-editor wire:model="body" preset="minimal" />
```

Or list your own buttons, in order. The plugins they need (links, colours, tables, images) are added for you:

```blade
<x-maxi-editor wire:model="body" :toolbar="['headingSelector', 'bold', 'italic', 'insertLink', 'insertUnorderedList', 'insertTable']" />
```

```jsx
<MaxiEditor value={body} onChange={setBody} toolbar={['headingSelector', 'bold', 'italic', 'insertLink']} />
```

[Toolbar items](API.md#toolbar-items) lists every button. Related buttons are grouped automatically; add `'|'` to place separators yourself. Buttons that don't fit move into a "More" menu.

With plain JavaScript (`MaxiEditor.set()` or `new MaxiEditor()`), there is no preset and plugins aren't added for you: pass `plugins` yourself, as in [Quick start](../README.md#quick-start).

In the components, `toolbar` is read when the editor is created. To change it later, give the component a new `key` (see [Changing options later](FRAMEWORKS.md#options)).

## Hide the toolbar

Pass an empty toolbar. The floating toolbar, the slash menu, Markdown shortcuts and keyboard shortcuts still work:

```blade
<x-maxi-editor wire:model="body" :toolbar="[]" />
```

## Change or turn off the floating toolbar

The floating toolbar appears when you select text. `bubbleMenu: false` turns it off, and a list of buttons replaces its own (bold, italic, underline, strikethrough, code, link, text colour and highlight):

```blade
<x-maxi-editor wire:model="body" :config="['bubbleMenu' => false]" />
<x-maxi-editor wire:model="body" :config="['bubbleMenu' => ['bold', 'italic', 'insertLink']]" />
```

Buttons whose plugin isn't loaded are skipped, so `insertLink` needs a link button in the toolbar (or `InsertLinkPlugin` in `plugins`).

## Turn off the slash menu or Markdown shortcuts

```blade
<x-maxi-editor wire:model="body" :config="['slashCommands' => false, 'markdownShortcuts' => false]" />
```

```jsx
<MaxiEditor value={body} onChange={setBody} slashCommands={false} markdownShortcuts={false} />
```

`typography: false` also stops `--` and `...` from becoming `—` and `…`.

## Limit the heading levels

`headingLevels` changes the text style menu, the slash menu and the Markdown shortcuts together:

```blade
<x-maxi-editor wire:model="body" :config="['headingLevels' => [2, 3]]" />
```

## Offer a fonts menu

Add `fontSelector` to the toolbar, and optionally your own fonts:

```blade
<x-maxi-editor wire:model="body"
    :toolbar="['fontSelector', 'bold', 'italic']"
    :config="['fonts' => [['label' => 'Inter', 'value' => 'Inter, sans-serif'], ['label' => 'Georgia', 'value' => 'Georgia, serif']]]" />
```

## Set the starting content

| You use | Starting content comes from |
| --- | --- |
| Blade with `wire:model` | The Livewire property |
| Blade in a plain form | `:value="$post->body"`, or `old('body')` after a failed validation |
| HTML markup | The textarea's content: `<textarea data-maxi-editor><p>Hello</p></textarea>` |
| React | `value`, or `defaultValue` for an uncontrolled editor |
| Vue | `v-model` |
| Svelte | `bind:value` |
| JavaScript | The element's HTML, or the `content` option |

## Read, change or clear the content

| You use | Read | Change or clear |
| --- | --- | --- |
| Livewire | `$this->body` | `$this->body = '<p>New</p>'`, `$this->reset('body')` |
| Alpine | `x-model` | Set the `x-model` property |
| React, Vue, Svelte | Your state | Set your state (`setBody('')`, `body.value = ''`, `body = ''`) |
| Any editor in JavaScript | `editor.getContent()` | `editor.setContent('<p>New</p>')`, `editor.setContent('')` |

An empty editor gives `''`, not `<p></p>`. Besides HTML, `editor.getText()` gives plain text, `editor.getJSON()` the document as JSON, and `editor.isEmpty()` whether it's empty.

## React to changes

| You use | Use |
| --- | --- |
| Livewire | `wire:model.live="body"`, then `updatedBody()` in the component |
| Alpine | `x-model`, then `$watch('body', ...)` |
| React | `onChange={(html, editor) => ...}` |
| Vue | `v-model`, or `@change="(html, editor) => ..."` |
| Svelte | `bind:value` with `$effect`, or `onChange` |
| JavaScript | `onChange` option, or `editor.on('change', () => ...)` |
| Markup editors | `textarea.addEventListener('input', ...)`: the textarea fires `input` as you type and `change` when the editor loses focus |

Also: `onFocus`, `onBlur` and `onSelectionChange` (or `editor.on('focus' | 'blur' | 'selectionChange', ...)`). See [Events](API.md#events).

## Show a word count

`statusBar` shows words, characters and reading time under the editor:

```blade
<x-maxi-editor wire:model="body" :config="['statusBar' => true]" />
```

To build your own, `editor.getStats()` returns `{ words, characters, charactersWithSpaces, paragraphs, sentences, lines, readingTimeMinutes }`.

## Make it read-only

```blade
<x-maxi-editor wire:model="body" readonly />
```

```jsx
<MaxiEditor value={body} readOnly={!canEdit} />
```

In HTML markup, `readonly` or `disabled` on the textarea works the same. In the components, changing `readOnly` updates the editor in place. In code: `editor.setReadOnly(true)`.

## Set the placeholder and label

The placeholder shows when the editor is empty. The label is the editor's accessible name, read by screen readers.

```blade
<label for="body">Body</label>
<x-maxi-editor id="body" wire:model="body" placeholder="Write your post…" />
```

In Blade and HTML markup, a `<label for>` (or `aria-label`) on the textarea becomes the label. In the components and JavaScript, pass `placeholder` and `ariaLabel`.

## Make it required

In Blade and HTML markup, add `required`. Submitting an empty editor highlights it, moves the focus there and shows the browser's message. Always validate on the server too (`'body' => 'required'` in Laravel).

In the components, check that the value isn't `''` before saving, or use your form library's rules (see [Forms](FRAMEWORKS.md#forms)).

## Paste as plain text

```blade
<x-maxi-editor wire:model="body" :config="['pasteAsPlainText' => true]" />
```

Pasted HTML is always sanitized, so this is only needed when you want no formatting at all.

## Upload images to my server

By default, images are embedded in the HTML as (shrunk) data URLs. To store them as files:

| You use | How |
| --- | --- |
| Livewire | Add the `WithMaxiEditorUploads` trait to the component. See [Image uploads](LARAVEL.md#image-uploads). |
| React, Vue, Svelte | Pass `uploadImage`: a function that takes the file and resolves to its URL. See [Image uploads](FRAMEWORKS.md#image-uploads). |
| JavaScript | The `uploadImage` option. See [Uploading images](FORMS.md#uploading-images). |
| HTML markup, or Blade without Livewire | A [preset](#add-my-own-toolbar-button) with `uploadImage` in it, since a function can't go in an attribute: `presets.withUploads = { ...presets.full, uploadImage }`, then `data-maxi-editor="withUploads"`. |

## Limit image size and types

In the browser, with `maxImageSize` (bytes), `allowedImageTypes`, and `maxImageWidth` / `maxImageHeight` (larger images are scaled down before embedding):

```blade
<x-maxi-editor wire:model="body" :config="['maxImageSize' => 2097152, 'allowedImageTypes' => ['image/png', 'image/jpeg']]" />
```

With Livewire uploads, the server's rules decide: `uploads.rules` in `config/maxi-editor.php`, or `maxiEditorUploadRules()` in the component.

## Remove images

Leave `insertImage` out of the toolbar (for example, use the `minimal` preset or your own list). Your server's sanitizer decides what is stored, so remove `img` there too if images must never be saved.

## Add my own toolbar button

A button comes from a **plugin**: an object with an `init(editor)` method that registers a command and a toolbar item:

```js
// timestamp-plugin.js
export class TimestampPlugin {
  static init(editor) {
    editor.registerCommand('insertTimestamp', () =>
      editor.run((state, dispatch) => {
        if (dispatch) dispatch(state.tr.insertText(new Date().toLocaleString()));
        return true;
      })
    );
    editor.registerToolbarItem('insertTimestamp', {
      label: 'Insert date and time',
      icon: 'plus',          // a built-in icon, or leave it out for a text button
      command: 'insertTimestamp'
    });
  }
}
```

Then add the button to the toolbar and the plugin to `plugins`. Starting from the `full` preset's buttons:

```jsx
// React (Vue and Svelte take the same props)
import { presets } from 'maxi-editor';
import { MaxiEditor } from 'maxi-editor/react';
import { TimestampPlugin } from './timestamp-plugin';

<MaxiEditor
  value={body}
  onChange={setBody}
  toolbar={[...presets.full.toolbar, 'insertTimestamp']}
  plugins={[TimestampPlugin]}
/>
```

```js
// JavaScript
MaxiEditor.set('#editor', {
  toolbar: ['bold', 'italic', 'insertTimestamp'],
  plugins: [TimestampPlugin]
});
```

**Blade and HTML markup** can't name a JavaScript plugin in an attribute. Instead, define a **preset** that includes it, and name the preset. This needs the editor bundled with Vite (see [Bundling with Vite instead](LARAVEL.md#bundling-with-vite-instead)), so your preset exists before the editors are created:

```js
// resources/js/app.js
import { presets, startAutoInit } from 'maxi-editor';
import 'maxi-editor/style.css';
import { TimestampPlugin } from './timestamp-plugin';

presets.blog = {
  ...presets.full,
  toolbar: [...presets.full.toolbar, 'insertTimestamp'],
  plugins: [TimestampPlugin]
};

startAutoInit();
```

```blade
<x-maxi-editor wire:model="body" preset="blog" />
```

In HTML markup: `<textarea data-maxi-editor="blog"></textarea>`. Other attributes still apply on top of the preset.

With `@maxiEditorAssets` or the CDN script, editors are created as soon as the script runs, so a preset added later is too late. [Slash menu entries](#add-a-slash-menu-entry) and [keyboard shortcuts](#add-a-keyboard-shortcut) can be added at any time, though.

Toolbar items can also have `isActive(editor)`, `isEnabled(editor)`, a `menu(editor)` for a dropdown, or their own `run(editor, button)`. See [Plugins](API.md#plugins).

## Add a slash menu entry

Slash menu entries can be added at any time, so this works with every way of creating the editor. For editors created from markup (Blade, `data-maxi-editor`), add it when each editor starts:

```html
<script>
  document.addEventListener('maxi:init', (event) => {
    event.detail.editor.registerSlashCommand({
      id: 'signature',
      label: 'Signature',
      hint: 'Insert my signature',
      icon: 'pencil',
      keywords: ['sign'],
      // Inserts text at the cursor
      run: (editor) => editor.run((state, dispatch) => {
        if (dispatch) dispatch(state.tr.insertText('— Sam'));
        return true;
      })
    });
  });
</script>
```

Put the script before the editor script (for example in the `<head>`, before `@maxiEditorAssets`), so it sees the first editors. In the components, use `onReady` (React, Svelte) or `@ready` (Vue): `onReady={(editor) => editor.registerSlashCommand({...})}`.

## Add a keyboard shortcut

Map a key to a [command](API.md#commands):

```blade
<x-maxi-editor wire:model="body" :config="['customShortcuts' => ['Mod-Shift-t' => 'insertTable']]" />
```

`Mod` is Cmd on a Mac and Ctrl elsewhere. In code: `editor.addShortcut('Mod-Shift-t', 'insertTable')`. Every built-in shortcut is in [Keyboard shortcuts](KEYBOARD_SHORTCUTS.md).

## Show saved content

Wrap it in the editor's content classes, so it looks as it did in the editor. The stylesheet must be on the page:

```blade
<article class="maxi-root maxi-content">{!! $post->body !!}</article>
```

```jsx
<article className="maxi-root maxi-content" dangerouslySetInnerHTML={{ __html: post.body }} />
```

```vue
<article class="maxi-root maxi-content" v-html="post.body" />
```

```svelte
<article class="maxi-root maxi-content">{@html post.body}</article>
```

Add `data-maxi-theme="dark"` for the dark colours. **Only output HTML you've sanitized on the server** (next section).

## Keep the HTML safe

The editor sanitizes everything in the browser, but anyone can send any HTML straight to your server. Sanitize it on the server when you save it or show it:
- in Laravel, with [mews/purifier](LARAVEL.md#tutorial-a-blog-post-editor-in-livewire) (step 4 of the tutorial);
- elsewhere, with a library such as DOMPurify (on Node), sanitize-html or bleach.

[Accepting HTML on the server](FORMS.md#accepting-html-on-the-server) lists what to allow.
