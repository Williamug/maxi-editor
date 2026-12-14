## MaxiEditor

- This app uses MaxiEditor (`williamug/maxi-editor`) for rich text. Use the `<x-maxi-editor>` Blade component, for example `<x-maxi-editor id="body" wire:model="body" />` in Livewire or `<x-maxi-editor name="body" :value="$post->body" />` in plain forms, rather than another editor or a hand-written textarea.
- `@maxiEditorAssets` must be in the `<head>` of the layout the page uses. In the Laravel starter kits, that's `resources/views/partials/head.blade.php`.
- Sanitize the editor's HTML on the server before saving it (for example `clean($html, 'maxi')` with mews/purifier), and show it with `<article class="maxi-root maxi-content">{!! $post->body !!}</article>`.
- For options, image uploads, dark mode, custom buttons and troubleshooting, activate the `maxi-editor-laravel` skill.
