# MaxiEditor for Laravel and Livewire

The `williamug/maxi-editor` Composer package gives you a Blade component that works with Livewire's `wire:model` and with ordinary forms, image uploads through Livewire, and the editor's script and stylesheet served by your app. It supports **Laravel 12 and 13**, **Livewire 3 and 4**, and **PHP 8.2+**.

```blade
<x-maxi-editor wire:model="body" />
```

Looking for a specific setting, like the theme, the toolbar or a word count? See [How do I…?](HOW_TO.md).

- [Installation](#installation)
- [Tutorial: a blog post editor in Livewire](#tutorial-a-blog-post-editor-in-livewire)
- [Livewire](#livewire)
- [Image uploads](#image-uploads)
- [Plain Blade forms](#plain-blade-forms)
- [Options](#options)
- [Dark mode](#dark-mode)
- [Custom buttons and plugins](#custom-buttons-and-plugins)
- [Without the Blade component](#without-the-blade-component)
- [Alpine.js](#alpinejs)
- [Bundling with Vite instead](#bundling-with-vite-instead)
- [Several editors, loops and modals](#several-editors-loops-and-modals)
- [Displaying saved content](#displaying-saved-content)
- [Troubleshooting](#troubleshooting)
- [AI coding agents and Laravel Boost](#ai-coding-agents-and-laravel-boost)
- [Supported versions](#supported-versions)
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

**Put it in the layout your pages really use.** Apps can have several layouts, and a page whose layout lacks `@maxiEditorAssets` shows no editor. In the Laravel starter kits (Livewire, with Flux), every layout includes `resources/views/partials/head.blade.php`, so add it at the end of that file:

```blade
{{-- resources/views/partials/head.blade.php --}}
@vite(['resources/css/app.css', 'resources/js/app.js'])
@fluxAppearance
@maxiEditorAssets
```

That's all. `@maxiEditorAssets` adds the stylesheet and a deferred script, served by your app from the package (at `/maxi-editor/...`), so they always match the installed version and are cached by browsers. To load them from jsDelivr instead, set `MAXI_EDITOR_ASSETS=cdn` in `.env`.

## Tutorial: a blog post editor in Livewire

This builds a page that creates and edits posts, with image uploads, from a fresh Laravel app with Livewire installed.

**1. Install the package and link the storage folder** (uploaded images go on the `public` disk):

```bash
composer require williamug/maxi-editor
php artisan storage:link
```

Check that `APP_URL` in `.env` is the address you open the app at, since image URLs are built from it.

**2. Add the assets to your layout**, `resources/views/components/layouts/app.blade.php` (Livewire 3) or `resources/views/layouts/app.blade.php` (Livewire 4). With a starter kit, use `resources/views/partials/head.blade.php` instead (see [Installation](#installation)):

```blade
<head>
    ...
    @livewireStyles
    @maxiEditorAssets
</head>
```

**3. A table and model.** `php artisan make:model Post -m`, then in the migration:

```php
$table->string('title');
$table->longText('body');
```

`longText`, because HTML with images or tables can be long. Run `php artisan migrate`, and add `protected $fillable = ['title', 'body'];` to the model.

**4. Clean HTML on the server.** Install [mews/purifier](https://github.com/mewebstudio/Purifier) and publish its config:

```bash
composer require mews/purifier
php artisan vendor:publish --provider="Mews\Purifier\PurifierServiceProvider"
```

In `config/purifier.php`, add a profile for the editor's HTML under `'settings'`:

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

And, in the same file, add the task-list attributes to `'custom_attributes'`, which already holds a line for `a` `target`:

```php
'custom_attributes' => [
    ['a', 'target', 'Enum#_blank,_self,_target,_top'],
    ['ul', 'data-type', 'Enum#s:taskList'],
    ['li', 'data-checked', 'Enum#true,false'],
],
```

`clean($html, 'maxi')` then keeps everything the editor produces (headings, colours, alignment, lists and task lists, links, images, tables) and removes scripts, event handlers, `javascript:` links and any other CSS. It removes `data:` image URLs too, so use it with [image uploads](#image-uploads). After changing the config, delete `storage/app/purifier` (its cache).

**5. The component.** `php artisan make:livewire EditPost` (on Livewire 4, add `--class`), then:

```php
namespace App\Livewire;

use App\Models\Post;
use Livewire\Attributes\Validate;
use Livewire\Component;
use Williamug\MaxiEditor\WithMaxiEditorUploads;

class EditPost extends Component
{
    use WithMaxiEditorUploads;

    public ?Post $post = null;

    #[Validate('required|string|max:255')]
    public string $title = '';

    #[Validate('required|string')]
    public string $body = '';

    public function mount(?Post $post = null): void
    {
        $this->post = $post;
        $this->title = $post?->title ?? '';
        $this->body = $post?->body ?? '';
    }

    public function save()
    {
        $this->validate();

        $data = ['title' => $this->title, 'body' => clean($this->body, 'maxi')];

        if ($this->post) {
            $this->post->update($data);
        } else {
            $this->post = Post::create($data);
        }

        session()->flash('status', 'Saved.');
    }

    public function render()
    {
        return view('livewire.edit-post');
    }
}
```

**6. The view**, `resources/views/livewire/edit-post.blade.php`:

```blade
<form wire:submit="save">
    @if (session('status')) <p>{{ session('status') }}</p> @endif

    <label for="title">Title</label>
    <input id="title" wire:model="title">
    @error('title') <p class="error">{{ $message }}</p> @enderror

    <label for="body">Body</label>
    <x-maxi-editor id="body" wire:model="body" placeholder="Write your post…" />
    @error('body') <p class="error">{{ $message }}</p> @enderror

    <button>Save</button>
</form>
```

**7. Routes**, in `routes/web.php`:

```php
Route::get('/posts/create', App\Livewire\EditPost::class);
Route::get('/posts/{post}/edit', App\Livewire\EditPost::class);
Route::get('/posts/{post}', fn (App\Models\Post $post) => view('posts.show', ['post' => $post]));
```

**8. Show the post**, in `resources/views/posts/show.blade.php` (see [Displaying saved content](#displaying-saved-content)):

```blade
<x-layouts.app>
    <h1>{{ $post->title }}</h1>
    <article class="maxi-root maxi-content">{!! $post->body !!}</article>
</x-layouts.app>
```

The body was cleaned when it was saved, so it's safe to output here. Open `/posts/create`, write something with an image, save, and open the post.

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
| `wire:model` | The Livewire property to bind, with any [modifier](#livewire). |
| `name` | The form field name, for [plain forms](#plain-blade-forms). |
| `value` | Initial HTML for plain forms (`old()` input wins after a failed validation). |
| `preset` | `full` (the default) or `minimal`, or [your own](HOW_TO.md#add-my-own-toolbar-button). See below. |
| `toolbar` | Your own list of [toolbar items](API.md#toolbar-items), replacing the preset's. The plugins they need are added for you. `:toolbar="[]"` hides the toolbar. |
| `height` | `'400px'`, or `'auto'` to grow with the content. |
| `theme` | `light` (the default), `dark`, `auto` to follow the operating system, or `class` to follow a `dark` class on `<html>` (see [Dark mode](#dark-mode)). |
| `config` | Any other [editor option](API.md#options), as a PHP array: `:config="['statusBar' => true]"`. |
| `uploads` | Force Livewire uploads on or off (by default they're on when the component uses the trait). |
| `id`, `placeholder`, `required`, `readonly`, `disabled`, `autofocus`, `aria-label` | Work as on a textarea. A `<label for>` matching the `id` becomes the editor's accessible name. |
| `class`, `style`, `wire:key`, `x-show`, `x-cloak` | Go on the editor's outer element, so `class="max-w-3xl"` sets its width. |
| Anything else | Goes on the textarea. |

The presets:

| Preset | Toolbar | Height |
| --- | --- | --- |
| `full` | undo, redo, text style, bold, italic, underline, strikethrough, code, text colour, highlight, alignment, bulleted, numbered and task lists, link, image, table | 300px |
| `minimal` | bold, italic, underline, link, bulleted and numbered lists | 200px |

Options you'll often want, all in `:config`:

| Option | Example | What it does |
| --- | --- | --- |
| `statusBar` | `true` | Word count, characters and reading time under the editor |
| `accentColor` | `'#e11d48'` | Colour of active buttons, focus rings, links and the caret |
| `minHeight`, `maxHeight` | `'200px'`, `'600px'` | Limits for `height="auto"` |
| `bubbleMenu` | `false`, or `['bold', 'italic', 'insertLink']` | The floating toolbar on selected text, or its buttons |
| `slashCommands`, `markdownShortcuts` | `false` | Turn off the `/` menu, or formatting as you type |
| `headingLevels` | `[2, 3]` | The heading levels offered |
| `pasteAsPlainText` | `true` | Remove all formatting from pasted content |
| `customShortcuts` | `['Mod-Shift-t' => 'insertTable']` | Your own keyboard shortcuts |

[How do I…?](HOW_TO.md) shows every one of these, and more, in Blade and in JavaScript.

Defaults for every editor live in `config/maxi-editor.php`:

```bash
php artisan vendor:publish --tag=maxi-editor-config
```

```php
return [
    'preset' => 'full',
    'config' => [],                           // any editor option, e.g. ['theme' => 'auto', 'statusBar' => true]
    'assets' => ['source' => 'local'],        // or 'cdn'
    'uploads' => [
        'disk' => 'public',
        'directory' => 'maxi-editor',
        'rules' => ['image', 'mimes:jpg,jpeg,png,gif,webp', 'max:5120'],
    ],
];
```

The attributes on one `<x-maxi-editor>` win over these defaults.

## Dark mode

| Your app | Use |
| --- | --- |
| A starter kit with Flux, or Tailwind's class-based dark mode (a `dark` class on `<html>`) | `theme="class"` |
| No dark mode switch, following the operating system | `theme="auto"` |
| Always light or always dark | `theme="light"`, `theme="dark"` |

Set it for every editor in `config/maxi-editor.php`:

```php
'config' => ['theme' => 'class'],
```

With `theme="class"`, the editor switches as soon as the class changes, for example when someone picks dark in Flux's appearance settings. For apps that mark dark mode another way, see [Follow my app's dark mode](HOW_TO.md#follow-my-apps-dark-mode).

## Custom buttons and plugins

Plugins are JavaScript, so they can't be written in a Blade attribute. To add your own toolbar button, bundle the editor with Vite and define a preset that includes your plugin, then use `preset="your-preset"`. [Add my own toolbar button](HOW_TO.md#add-my-own-toolbar-button) shows how. Slash menu entries and keyboard shortcuts work with `@maxiEditorAssets` too: see [Add a slash menu entry](HOW_TO.md#add-a-slash-menu-entry).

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

## Several editors, loops and modals

Each `<x-maxi-editor>` is independent. In a loop, give each one a `wire:key`, as Livewire expects for anything in a loop. It goes on the editor's outer element:

```blade
@foreach ($sections as $index => $section)
    <x-maxi-editor wire:model="sections.{{ $index }}.body" wire:key="section-{{ $section['id'] }}" preset="minimal" />
@endforeach
```

Editors added or removed by `@if`, loops, `wire:navigate`, Alpine or a modal are created and cleaned up automatically. An editor in a hidden modal or tab works when it's shown; `x-show` and `x-cloak` also go on the outer element.

To control an editor from your component's JavaScript, use its textarea:

```blade
<x-maxi-editor id="body" wire:model="body" />
<button type="button" x-on:click="document.getElementById('body').maxiEditor.focus()">Edit</button>
```

## Displaying saved content

The editor's HTML looks the same outside the editor when you put it inside the editor's content classes. The stylesheet comes from `@maxiEditorAssets`:

```blade
<article class="maxi-root maxi-content">
    {!! $post->body !!}
</article>
```

- Add `data-maxi-theme="dark"` for the dark colours, and `style="--maxi-content-padding: 0"` to remove the padding.
- Task lists show read-only checkboxes.
- If you use Tailwind's `prose` classes instead, the HTML works there too, but task lists, colours and alignment look as `prose` styles them.

**Only output HTML you've cleaned on the server.** The editor sanitizes everything in the browser, but anyone can send any HTML straight to your server. Clean it when you save it (as in the [tutorial](#tutorial-a-blog-post-editor-in-livewire)) or when you display it, with [mews/purifier](https://github.com/mewebstudio/Purifier). [Accepting HTML on the server](FORMS.md#accepting-html-on-the-server) lists the elements and attributes to allow. See also [SECURITY.md](../SECURITY.md).

To get plain text, for example for a summary or search index: `Str::limit(strip_tags($post->body), 200)`.

## Troubleshooting

**There's no editor, or a plain textarea instead.** `@maxiEditorAssets` is missing from the layout the page really uses, or the script didn't load. Apps often have several layouts: in the Laravel starter kits, put it in `resources/views/partials/head.blade.php`, which every layout includes. To check, view the page's source and search for `maxi-editor.min.js`. Check the browser console and network tab. If you run `php artisan route:cache`, clear and rebuild it after installing the package, so its asset route is included.

**The editor shows, but changes aren't saved.** Check that `wire:model` names a public property, and with `wire:model.blur` on Livewire 4, use `wire:model.live.blur`. In a plain form, check that the component has a `name`.

**Clicking Save does nothing and no error is shown.** Check the browser console. A 419 response means the session expired or the component can't be resolved on update: components outside `App\Livewire` must be registered with `Livewire::component()`.

**Uploaded images are broken.** Run `php artisan storage:link`, and check that `APP_URL` matches the address you use, including the port.

**Images are embedded as long `data:` URLs.** The component doesn't use the `WithMaxiEditorUploads` trait, or you passed `:uploads="false"`.

**Images over 2 MB are refused even though the limit is 5 MB.** PHP's `upload_max_filesize` and `post_max_size`, and Livewire's `temporary_file_upload.rules` (12 MB by default), apply first.

**Saved content looks different on the page.** Wrap it in `class="maxi-root maxi-content"` (see [Displaying saved content](#displaying-saved-content)), and check that your sanitizer keeps the `style` attributes the editor uses.

**The editor appears twice or loses its toolbar after navigating.** Make sure you aren't also creating editors yourself with `MaxiEditor.set()` on the same textarea, and that the script is loaded once (`@maxiEditorAssets` only in the layout).

## AI coding agents and Laravel Boost

The package ships agent skills and a guideline for [Laravel Boost](https://laravel.com/docs/boost), so your coding agent knows how to use the component, where `@maxiEditorAssets` goes, how to sanitize, and how to fix common problems. After installing the package, run `php artisan boost:update` and add `williamug/maxi-editor` when asked (or select it in `php artisan boost:install`). See [AI coding agents](AI_AGENTS.md).

## Supported versions

| Package | Laravel | Livewire | PHP |
| --- | --- | --- | --- |
| 3.x | 12, 13 | 3, 4 (optional) | 8.2+ |

Livewire is optional: the Blade component works in plain forms without it. Laravel 11 and older aren't supported, because their remaining releases have unfixed security advisories.

## How it works

You don't need this to use the package, but it helps when debugging.

- The component renders a `<textarea>` with `data-maxi-editor`, inside a `<div wire:ignore>`. The script turns every `[data-maxi-editor]` element into an editor, including ones added later by Livewire, Alpine or `wire:navigate`, and destroys editors whose element is removed.
- The editor keeps the hidden textarea in step both ways. Typing fires `input` on it, and leaving the editor fires `change` and `blur`, which is what `wire:model` and `x-model` listen for. When Livewire or Alpine sets `textarea.value`, the editor shows the new content without echoing it back.
- `wire:ignore` stops Livewire's DOM diffing from touching the editor. Server-side changes still arrive, through `wire:model`.
- Each editor is available as `element.maxiEditor` on its textarea, for example `document.getElementById('body').maxiEditor.focus()`. A `maxi:init` event (with `event.detail.editor`) bubbles from the textarea when an editor is created, so a listener added before the editors start, such as `document.addEventListener('maxi:init', ...)` in your bundle, sees every one.
