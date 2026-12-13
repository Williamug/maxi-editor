# Forms

MaxiEditor is built to sit in a form like any other field. This guide covers forms with no JavaScript, validation, editors added later, Alpine.js, uploading images to your own server, and what to do with the HTML on the server.

For Laravel and Livewire, see [the Laravel guide](LARAVEL.md); everything here applies there too.

- [A form field with no JavaScript](#a-form-field-with-no-javascript)
- [How the textarea and the editor stay in step](#how-the-textarea-and-the-editor-stay-in-step)
- [Validation](#validation)
- [Several editors, and editors added later](#several-editors-and-editors-added-later)
- [Alpine.js](#alpinejs)
- [Other libraries](#other-libraries)
- [Uploading images](#uploading-images)
- [Accepting HTML on the server](#accepting-html-on-the-server)

A working page with all of this is in [`examples/forms.html`](../examples/forms.html). Run `npm run dev` and open `/examples/forms.html`.

`data-maxi-editor` and the textarea behaviour described here need MaxiEditor 3.1 or later.

## A form field with no JavaScript

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.css">
<script src="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.js" defer></script>

<form method="post" action="/posts">
  <label for="body">Body</label>
  <textarea id="body" name="body" data-maxi-editor required placeholder="Write your post…"></textarea>
  <button>Publish</button>
</form>
```

The textarea is hidden and replaced by the editor, and the form submits the editor's HTML as `body`.

Choose the toolbar with a preset (`data-maxi-editor="minimal"`) or JSON options (`data-maxi-editor='{"toolbar": ["bold", "italic", "insertLink"]}'`): see [Creating editors from markup](API.md#creating-editors-from-markup).

These textarea attributes are used:

| Attribute | Effect |
| --- | --- |
| `<label for>` or `aria-label` | The editor's accessible name |
| `placeholder` | Shown while the editor is empty |
| `required` | Checked when the form is submitted (see [Validation](#validation)) |
| `readonly`, `disabled` | The editor is read-only (a disabled textarea isn't submitted, as usual) |
| `autofocus` | The editor takes the focus |
| `name`, `id`, `form` | Unchanged: the textarea is still the form field |

## How the textarea and the editor stay in step

The textarea stays the real form field, and behaves as if the user were typing in it:

- Every change in the editor updates `textarea.value` and fires an **`input`** event on the textarea.
- Leaving the editor after a change fires **`change`**, and leaving it fires **`blur`**.
- Setting **`textarea.value`** from code updates the editor, without firing `input` back.
- **Resetting the form** restores the editor's original content.

So `new FormData(form)`, form libraries, validation libraries, Livewire's `wire:model`, Alpine's `x-model` and your own `input` listeners all work without knowing an editor is there:

```js
const textarea = document.getElementById('body');
textarea.addEventListener('input', () => {
  document.getElementById('preview').innerHTML = textarea.value; // sanitized on the server before display elsewhere!
});
textarea.value = '<p>Replaced from code</p>'; // the editor shows this
```

The editor itself is `textarea.maxiEditor`, with the whole [API](API.md#methods).

## Validation

**`required`**: browsers can't show their "Please fill in this field" message on a hidden textarea, and without help they block the form with no explanation. MaxiEditor handles it. When the form is submitted with the editor empty:

- the editor gets a red outline and `aria-invalid="true"`;
- it takes the focus, unless another invalid field comes before it in the form;
- the browser's own (translated) message is shown in a short notification.

The outline goes away as soon as the content is valid.

**Other rules**, such as a minimum length, belong in your own validation or on the server, as with any rich text. For a quick check in the browser:

```js
form.addEventListener('submit', (event) => {
  const editor = document.getElementById('body').maxiEditor;
  if (editor.getStats().words < 20) {
    event.preventDefault();
    editor.notify('Please write at least 20 words.', 'error');
    editor.focus();
  }
});
```

**Server-side errors**: when the server redisplays the form after an error, put the submitted HTML back in the textarea (escaped), and the editor shows it again.

## Several editors, and editors added later

Each `[data-maxi-editor]` element gets its own editor. Repeated fields work as usual:

```html
<textarea name="answers[]" data-maxi-editor="minimal"></textarea>
<textarea name="answers[]" data-maxi-editor="minimal"></textarea>
```

Elements added to the page later, for example by a "Add another" button, Livewire, Alpine's `x-if`, htmx or a modal, get an editor as soon as they appear. Editors whose element is removed are destroyed, so nothing leaks. You don't have to call anything.

If the browser's Back button restores a page from a snapshot (`wire:navigate`, Turbo and htmx history do this), each field still gets exactly one working editor.

## Alpine.js

`x-model` works in both directions:

```html
<div x-data="{ body: '<p>Hello</p>' }">
  <textarea x-model="body" data-maxi-editor="minimal"></textarea>

  <p>Words: <span x-text="body.replace(/<[^>]+>/g, ' ').trim().split(/\s+/).filter(Boolean).length"></span></p>
  <button type="button" x-on:click="body = ''">Clear</button>
</div>
```

`x-model.lazy`, which updates on `change`, works too.

## Other libraries

Anything that reads a textarea's value or listens for `input`/`change` works with an editor textarea, because the textarea really holds the value and really fires those events. If a library writes to the field, it should set `textarea.value`, which updates the editor.

When you need the editor itself, wait for it with the `maxi:init` event, which bubbles from the element:

```js
document.addEventListener('maxi:init', (event) => {
  const { editor } = event.detail;
  editor.on('change', () => autosave(editor.getContent()));
});
```

## Uploading images

By default, images (from the toolbar, paste or drag and drop) are shrunk and embedded in the HTML as data URLs. That's fine for small content, but it makes the HTML large. To store images on your server instead, give the editor an `uploadImage` function that uploads the file and returns its URL:

```js
MaxiEditor.set('#body', {
  toolbar: ['bold', 'italic', 'insertImage'],
  plugins: [MaxiEditor.ImageUploadPlugin],
  async uploadImage(file) {
    const data = new FormData();
    data.append('image', file);
    const response = await fetch('/uploads/images', {
      method: 'POST',
      body: data,
      headers: { 'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]').content }
    });
    const result = await response.json();
    if (!response.ok) {
      const error = new Error('Upload failed');
      error.userMessage = result.message || 'The image could not be uploaded.'; // shown to the user
      throw error;
    }
    return result.url;
  }
});
```

With `data-maxi-editor`, pass the function with `initElement`, since functions can't be written in HTML:

```js
import { initElement } from 'maxi-editor';
initElement(document.getElementById('body'), { uploadImage: myUpload });
```

Your upload endpoint should check that the file really is an image (by its content, not its name), limit its size, refuse SVG (it can contain scripts), and store it under a random name. `maxImageSize` and `allowedImageTypes` give users a quick check in the browser, but only the server's checks count.

In Laravel with Livewire, the `WithMaxiEditorUploads` trait does all of this for you: see [Image uploads](LARAVEL.md#image-uploads).

## Accepting HTML on the server

The editor sanitizes everything in the browser, but your server receives whatever the browser sends, and anyone can send anything. **Clean the HTML on the server before you store or display it.** Allow only the elements the editor produces:

| Platform | Library |
| --- | --- |
| PHP / Laravel | [mews/purifier](https://github.com/mewebstudio/Purifier) (HTML Purifier, which also filters CSS). A tested configuration is in the [Laravel tutorial](LARAVEL.md#tutorial-a-blog-post-editor-in-livewire). |
| Node.js | [DOMPurify](https://github.com/cure53/DOMPurify) with [jsdom](https://github.com/jsdom/jsdom), or [sanitize-html](https://github.com/apostrophecms/sanitize-html) |
| Python | [nh3](https://github.com/messense/nh3) |
| Ruby / Rails | `sanitize` helper ([Rails::Html::Sanitizer](https://github.com/rails/rails-html-sanitizer)) |

The editor's output uses these elements and attributes, so they're what your sanitizer should allow:

- **Text:** `p`, `h1`–`h6`, `strong`, `em`, `u`, `s`, `code`, `br`, `span` and `mark`. The `style` attribute is used only for `color`, `background-color`, `font-family`, `text-align` and `margin-left` (colours are written as `rgb(…)`). Indented blocks also have `data-indent`.
- **Blocks:** `blockquote`, `pre` (containing `code`) and `hr`.
- **Lists:** `ul`, `ol` (`start`) and `li`. Task lists are `ul data-type="taskList"`, with `li data-checked="true|false"`.
- **Links:** `a` (`href`, `title`, `target`, `rel`). Allow only `http:`, `https:`, `mailto:`, `tel:` and relative URLs.
- **Images:** `img` (`src`, `alt`, `title`, `width`). Allow data URLs only if you accept embedded images.
- **Tables:** `table`, `tbody`, `tr`, `th`, `td` (`colspan`, `rowspan`, `data-colwidth`, and `style` for `background-color`).

See [SECURITY.md](../SECURITY.md) for more.
