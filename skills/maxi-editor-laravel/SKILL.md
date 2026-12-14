---
name: maxi-editor-laravel
description: "Use when adding, configuring or debugging the MaxiEditor rich text editor in a Laravel app (Composer package williamug/maxi-editor): the <x-maxi-editor> Blade component, @maxiEditorAssets, Livewire wire:model binding, image uploads with the WithMaxiEditorUploads trait, plain Blade forms with old() input, sanitizing with mews/purifier, showing saved HTML, dark mode with Flux or Tailwind, and custom toolbar buttons. Also when an editor doesn't appear, doesn't save, or images break. For plain HTML/JavaScript use maxi-editor; for React, Vue or Svelte (including Inertia) use maxi-editor-frameworks."
license: MIT
metadata:
  author: Williamug
---

# MaxiEditor for Laravel and Livewire

`williamug/maxi-editor` (Composer) gives a Blade component that works with Livewire's `wire:model` and with ordinary forms, image uploads through Livewire, and the editor's script and stylesheet served by the app. Laravel 12 and 13, Livewire 3 and 4 (optional), PHP 8.2+.

Full guide: `vendor/williamug/maxi-editor/docs/LARAVEL.md`, or https://github.com/Williamug/maxi-editor/blob/main/docs/LARAVEL.md. Short answers per setting: `docs/HOW_TO.md`.

## Setup

```bash
composer require williamug/maxi-editor
```

Add `@maxiEditorAssets` to the `<head>` of **the layout the page really uses**. This is the most common mistake: apps often have several layouts. In the Laravel starter kits (Livewire with Flux), every layout includes `resources/views/partials/head.blade.php`, so add it at the end of that file:

```blade
@vite(['resources/css/app.css', 'resources/js/app.js'])
@fluxAppearance
@maxiEditorAssets
```

Then:

```blade
<label for="body">Body</label>
<x-maxi-editor id="body" wire:model="body" placeholder="Write your post…" />
@error('body') <p class="text-red-600">{{ $message }}</p> @enderror
```

## The component

| Attribute | Meaning |
| --- | --- |
| `wire:model` | Livewire property, with any modifier |
| `name`, `:value` | For plain forms (`old()` input wins after a failed validation) |
| `preset` | `full` (default) or `minimal`, or a custom preset (see Custom buttons) |
| `:toolbar` | Your own list of toolbar items; the plugins they need are added. `:toolbar="[]"` hides it |
| `height` | `'400px'`, or `'auto'` to grow with the content |
| `theme` | `light` (default), `dark`, `auto` (operating system), `class` (a `dark` class on `<html>`) |
| `:config` | Any other editor option as a PHP array, e.g. `:config="['statusBar' => true, 'accentColor' => '#e11d48']"` |
| `:uploads` | Force Livewire uploads on or off |
| `id`, `placeholder`, `required`, `readonly`, `disabled`, `autofocus`, `aria-label` | As on a textarea. A `<label for>` matching `id` is the accessible name |
| `class`, `style`, `wire:key`, `x-show`, `x-cloak` | Go on the outer element (`class="max-w-3xl"` sets the width) |

Presets: `full` = undo, redo, text style, bold, italic, underline, strikethrough, code, text colour, highlight, alignment, bulleted/numbered/task lists, link, image, table (300px). `minimal` = bold, italic, underline, link, bulleted and numbered lists (200px).

Common `:config` keys: `statusBar`, `accentColor`, `minHeight`, `maxHeight`, `bubbleMenu` (`false` or a list), `slashCommands`, `markdownShortcuts`, `headingLevels`, `pasteAsPlainText`, `customShortcuts` (`['Mod-Shift-t' => 'insertTable']`), `maxImageSize`, `allowedImageTypes`. Every option: `docs/API.md#options`.

App-wide defaults: `php artisan vendor:publish --tag=maxi-editor-config`, then in `config/maxi-editor.php` set `'preset'` and `'config'` (e.g. `'config' => ['theme' => 'class', 'statusBar' => true]`). Attributes on a component win. `MAXI_EDITOR_ASSETS=cdn` serves the assets from jsDelivr instead of the app.

## Livewire

The component already wraps itself in `wire:ignore`; don't add another. A plain `public string $body = '';` property is enough.

| Write | Behaviour |
| --- | --- |
| `wire:model="body"` | Sent with the next request (for example on save) |
| `wire:model.live="body"` | Sent as you type (debounced); `updatedBody()` runs |
| `wire:model.live.debounce.1s="body"` | At most once a second |
| `wire:model.blur` (Livewire 3), `wire:model.live.blur` (Livewire 4) | When the editor loses focus |
| `$this->body = '…'`, `$this->reset('body')` | The editor shows the new content |
| `wire:model="post.body"`, form objects | Nested properties work |

Re-renders, validation errors, `@if`, loops and `wire:navigate` keep the editor working. In loops, give each component a `wire:key`. To reach the editor in JavaScript: `document.getElementById('body').maxiEditor`.

## Image uploads

Add the trait, link storage, and set `APP_URL` to the address the app is opened at (including the port):

```php
use Williamug\MaxiEditor\WithMaxiEditorUploads;

class EditPost extends Component
{
    use WithMaxiEditorUploads; // includes Livewire's WithFileUploads

    public string $body = '';
}
```

```bash
php artisan storage:link
```

Images are validated (`image`, `mimes:jpg,jpeg,png,gif,webp`, `max:5120` by default) and stored on the `public` disk in `maxi-editor/`. Change that in `config/maxi-editor.php` (`uploads.disk`, `uploads.directory`, `uploads.rules`) or per component by overriding `maxiEditorUploadRules(): array` and `storeMaxiEditorImage(TemporaryUploadedFile $file): string` (return the URL). Without the trait, images are embedded as data URLs.

## Sanitize before saving

Never store or output the HTML unsanitized: anyone can post any HTML to the server. With `mews/purifier` (`composer require mews/purifier`, then `php artisan vendor:publish --provider="Mews\Purifier\PurifierServiceProvider"`), add a profile under `'settings'` in `config/purifier.php`:

```php
'maxi' => [
    'HTML.Doctype' => 'HTML 4.01 Transitional',
    'HTML.Allowed' => 'p[style],h1[style],h2[style],h3[style],h4[style],h5[style],h6[style],'
        .'strong,em,u,s,code,br,span[style],mark[style],blockquote,pre,hr,'
        .'ul[data-type],ol[start],li[data-checked],a[href|title|target|rel],img[src|alt|title|width],'
        .'table,tbody,tr,th[colspan|rowspan|style],td[colspan|rowspan|style]',
    'CSS.AllowedProperties' => 'color,background-color,font-family,text-align,margin-left',
    'Attr.AllowedRel' => 'noopener,noreferrer',
    'URI.AllowedSchemes' => ['http' => true, 'https' => true, 'mailto' => true, 'tel' => true],
    'AutoFormat.AutoParagraph' => false,
    'AutoFormat.RemoveEmpty' => false,
],
```

and in the same file's `'custom_attributes'`:

```php
['ul', 'data-type', 'Enum#s:taskList'],
['li', 'data-checked', 'Enum#true,false'],
```

Then save `clean($this->body, 'maxi')`. It removes `data:` image URLs, so use it with the upload trait. After changing the config, delete `storage/app/purifier`. Use a `longText` column for the body.

## Showing saved content

```blade
<article class="maxi-root maxi-content">{!! $post->body !!}</article>
```

Only for HTML that was cleaned when saved. `data-maxi-theme="dark"` for dark colours. Plain text: `Str::limit(strip_tags($post->body), 200)`.

## Plain Blade forms

```blade
<form method="POST" action="{{ route('posts.update', $post) }}">
    @csrf @method('PUT')
    <label for="body">Body</label>
    <x-maxi-editor name="body" id="body" :value="$post->body" required />
    <button>Save</button>
</form>
```

`required` works (an empty editor is highlighted and focused). Validate on the server too.

## Dark mode

- Flux appearance switcher or Tailwind's class-based dark mode (a `dark` class on `<html>`): `theme="class"`, or `'config' => ['theme' => 'class']` for every editor. Needs version 3.3 or later.
- Following the operating system only: `theme="auto"`.
- `theme="auto"` does **not** follow Flux's switcher when it differs from the system setting.

## Custom buttons and plugins

Plugins are JavaScript and can't go in a Blade attribute. Bundle the editor with Vite instead of `@maxiEditorAssets` (`npm install maxi-editor`), define a preset before starting, and name it:

```js
// resources/js/app.js
import { presets, startAutoInit } from 'maxi-editor';
import 'maxi-editor/style.css';
import { TimestampPlugin } from './timestamp-plugin';

presets.blog = { ...presets.full, toolbar: [...presets.full.toolbar, 'insertTimestamp'], plugins: [TimestampPlugin] };
startAutoInit();
```

```blade
<x-maxi-editor wire:model="body" preset="blog" />
```

Slash menu entries and keyboard shortcuts also work with `@maxiEditorAssets`: add them in `document.addEventListener('maxi:init', (e) => e.detail.editor.registerSlashCommand({...}))`, in a script that runs before the editor script.

## Testing

The editor is a textarea bound to a normal property, so Livewire tests set it directly: `Livewire::test(EditPost::class)->set('body', '<p>Hi</p>')->call('save')->assertHasNoErrors();`.

## Troubleshooting

- **No editor, or a plain textarea:** `@maxiEditorAssets` is missing from the layout the page uses (starter kits: `partials/head.blade.php`), or the script failed. Search the page source for `maxi-editor.min.js`. After `php artisan route:cache`, rebuild it so the asset route is included.
- **Changes aren't saved:** `wire:model` must name a public property; on Livewire 4 use `wire:model.live.blur`, not `wire:model.blur`. In plain forms, the component needs `name`.
- **Save does nothing:** check the console; a 419 means the session expired or the component isn't resolvable (register components outside `App\Livewire` with `Livewire::component()`).
- **Broken images:** run `php artisan storage:link`; `APP_URL` must match the address used, including the port.
- **Images saved as long `data:` URLs:** the component lacks `WithMaxiEditorUploads`, or `:uploads="false"`.
- **Images over 2 MB refused:** PHP's `upload_max_filesize` / `post_max_size` and Livewire's `temporary_file_upload.rules` apply first.
- **Saved content looks different:** wrap it in `class="maxi-root maxi-content"` and keep the `style` attributes in the purifier profile.
- **Editor twice, or toolbar lost after navigating:** don't also call `MaxiEditor.set()` on the textarea, and load the script once (only in the layout).
