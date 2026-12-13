# MaxiEditor for Laravel and Livewire

The `williamug/maxi-editor` Composer package gives you a Blade component that works with Livewire's `wire:model` and with ordinary forms, image uploads through Livewire, and the editor's script and stylesheet served by your app. It supports **Laravel 12 and 13**, **Livewire 3 and 4**, and **PHP 8.2+**.

```blade
<x-maxi-editor wire:model="body" />
```

- [Installation](#installation)
- [Livewire](#livewire)
- [Image uploads](#image-uploads)
- [Plain Blade forms](#plain-blade-forms)
- [Options](#options)
- [Without the Blade component](#without-the-blade-component)
- [Alpine.js](#alpinejs)
- [Bundling with Vite instead](#bundling-with-vite-instead)
- [Displaying the HTML safely](#displaying-the-html-safely)
- [How it works](#how-it-works)

## Installation

```bash
composer require williamug/maxi-editor
```

Add the editor's assets to your layout's `<head>`:

```blade
<head>
    ...
    @maxiEditorAssets
</head>
```

That's all. `@maxiEditorAssets` adds the stylesheet and a deferred script, served by your app from the package (at `/maxi-editor/...`), so they always match the installed version and are cached by browsers. To load them from jsDelivr instead, set `MAXI_EDITOR_ASSETS=cdn` in `.env`.

## Livewire

```php
use Livewire\Component;

class EditPost extends Component
{
    public string $body = '';

    public function save()
    {
        $this->validate(['body' => 'required|string']);
        // ...
    }
}
```

```blade
<form wire:submit="save">
    <x-maxi-editor wire:model="body" />
    @error('body') <p class="text-red-600">{{ $message }}</p> @enderror
    <button>Save</button>
</form>
```

Everything you'd expect from a normal input works:

| You write | What happens |
| --- | --- |
| `wire:model="body"` | The editor's HTML is sent with the next request (for example on save). |
| `wire:model.live="body"` | Sent as you type (debounced, like any input). |
| `wire:model.live.debounce.1s="body"` | Sent at most once a second. |
| `wire:model.blur="body"` (Livewire 3), `wire:model.live.blur="body"` (Livewire 4) | Sent when the editor loses focus. |
| `$this->body = '...'`, `$this->reset('body')` | The editor shows the new content. |
| `wire:model="post.body"`, form objects | Nested properties work too. |
| Re-renders, validation errors, `@if`, `wire:navigate` | The editor keeps its content and toolbar. Editors removed by `@if` or by navigating away are cleaned up. |

The editor starts with the property's value already rendered by the server, so there's no flash of empty content.

## Image uploads

Add the `WithMaxiEditorUploads` trait to the component, and images pasted, dropped or chosen in the editor are uploaded with Livewire's file uploads and stored by your app. Nothing else to configure:

```php
use Livewire\Component;
use Williamug\MaxiEditor\WithMaxiEditorUploads;

class EditPost extends Component
{
    use WithMaxiEditorUploads; // includes Livewire's WithFileUploads

    public string $body = '';
}
```

Images are validated (`image`, `mimes:jpg,jpeg,png,gif,webp` and up to 5 MB by default) and stored on the `public` disk in `maxi-editor/`. The editor then inserts the disk's URL. Refused images show the validation message in the editor.

The `public` disk needs `php artisan storage:link`, and its URLs use `APP_URL`, so set that correctly.

Change the defaults in the config file (see [Options](#options)), or per component:

```php
use Livewire\Features\SupportFileUploads\TemporaryUploadedFile;

class EditPost extends Component
{
    use WithMaxiEditorUploads;

    protected function maxiEditorUploadRules(): array
    {
        return ['image', 'max:2048', 'dimensions:max_width=4000'];
    }

    protected function storeMaxiEditorImage(TemporaryUploadedFile $file): string
    {
        $path = $file->store('posts', 's3');

        return Storage::disk('s3')->url($path);
    }
}
```

Without the trait, images are embedded in the HTML as (shrunk) data URLs.

## Plain Blade forms

```blade
<form method="POST" action="{{ route('posts.update', $post) }}">
    @csrf
    @method('PUT')

    <label for="body">Body</label>
    <x-maxi-editor name="body" id="body" :value="$post->body" required />
    @error('body') <p class="text-red-600">{{ $message }}</p> @enderror

    <button>Save</button>
</form>
```

- After a failed validation, the editor shows the submitted content (`old('body')`) instead of `:value`. Array names like `post[body]` work too.
- The `<label>` becomes the editor's accessible name.
- `required` works: submitting an empty editor highlights it, moves the focus there and shows the browser's message. (A hidden textarea would otherwise block the form silently.)
- `placeholder`, `readonly`, `disabled` and `autofocus` work as on a textarea.

## Options

```blade
<x-maxi-editor
    wire:model="body"
    preset="minimal"
    height="400px"
    theme="auto"
    :toolbar="['bold', 'italic', 'insertLink', 'insertUnorderedList']"
    :config="['statusBar' => true, 'accentColor' => '#e11d48']"
    class="mt-4"
/>
```

| Attribute | Description |
| --- | --- |
| `preset` | `full` (the default: headings, formatting, colours, lists, links, images and tables) or `minimal` (bold, italic, underline, links and lists). |
| `toolbar` | Your own list of [toolbar items](../README.md#toolbar-items). The plugins they need are added for you. |
| `height`, `theme` | Shortcuts for those editor options. |
| `config` | Any [editor option](../README.md#configuration), as an array. |
| `value` | Initial HTML for plain forms. |
| `uploads` | Force Livewire uploads on or off (by default they're on when the component uses the trait). |
| `class`, `style` | Applied to the wrapper. Every other attribute goes on the textarea. |

Defaults for every editor live in `config/maxi-editor.php`:

```bash
php artisan vendor:publish --tag=maxi-editor-config
```

```php
return [
    'preset' => 'full',
    'config' => ['theme' => 'auto'],          // any editor option
    'assets' => ['source' => 'local'],        // or 'cdn'
    'uploads' => [
        'disk' => 'public',
        'directory' => 'maxi-editor',
        'rules' => ['image', 'mimes:jpg,jpeg,png,gif,webp', 'max:5120'],
    ],
];
```

To change the component's markup: `php artisan vendor:publish --tag=maxi-editor-views`.

## Without the Blade component

The Blade component is a convenience. The editor works in any Livewire view with plain markup, as long as you wrap it in `wire:ignore` so Livewire's re-renders leave it alone:

```blade
<div wire:ignore>
    <textarea wire:model="body" data-maxi-editor></textarea>
</div>
```

`data-maxi-editor` takes a preset name (`data-maxi-editor="minimal"`) or JSON options (`data-maxi-editor='{"toolbar": ["bold", "italic"]}'`). Add `data-maxi-uploads` for Livewire uploads (with the trait).

## Alpine.js

`x-model` works the same way, with no wrapper needed outside Livewire:

```html
<div x-data="{ body: '<p>Hello</p>' }">
    <textarea x-model="body" data-maxi-editor="minimal"></textarea>
    <button x-on:click="body = ''">Clear</button>
</div>
```

## Bundling with Vite instead

If you'd rather bundle the editor with your own JavaScript, install it from npm, leave out `@maxiEditorAssets`, and start it in `resources/js/app.js`:

```bash
npm install maxi-editor
```

```js
import { startAutoInit } from 'maxi-editor';
import 'maxi-editor/style.css';

startAutoInit();
```

The Blade component and the trait work the same either way.

## Displaying the HTML safely

The editor sanitizes everything in the browser, but anyone can send any HTML straight to your server. **Always clean the HTML on the server before you display it with `{!! !!}`**, for example with [mews/purifier](https://github.com/mewebstudio/Purifier) or Symfony's [HtmlSanitizer](https://symfony.com/doc/current/html_sanitizer.html):

```php
$post->body = clean($request->input('body')); // mews/purifier
```

See [SECURITY.md](../SECURITY.md).

## How it works

You don't need this to use the package, but it helps when debugging.

- The component renders a `<textarea>` with `data-maxi-editor`, inside a `<div wire:ignore>`. The script turns every `[data-maxi-editor]` element into an editor, including ones added later by Livewire, Alpine or `wire:navigate`, and destroys editors whose element is removed.
- The editor keeps the hidden textarea in step both ways. Typing fires `input` on it, and leaving the editor fires `change` and `blur`, which is what `wire:model` and `x-model` listen for. When Livewire or Alpine sets `textarea.value`, the editor shows the new content without echoing it back.
- `wire:ignore` stops Livewire's DOM diffing from touching the editor. Server-side changes still arrive, through `wire:model`.
- Each editor is available as `element.maxiEditor` on its textarea, for example `document.getElementById('body').maxiEditor.focus()`. A `maxi:init` event (with `event.detail.editor`) bubbles from the textarea when an editor is created, so a listener added before the editors start, such as `document.addEventListener('maxi:init', ...)` in your bundle, sees every one.
