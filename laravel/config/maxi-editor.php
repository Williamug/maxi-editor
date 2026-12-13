<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default toolbar preset
    |--------------------------------------------------------------------------
    |
    | 'full' (headings, formatting, colours, lists, links, images, tables) or
    | 'minimal' (bold, italic, underline, links and lists). Each editor can
    | choose its own with <x-maxi-editor preset="minimal" />.
    |
    */

    'preset' => 'full',

    /*
    |--------------------------------------------------------------------------
    | Default editor options
    |--------------------------------------------------------------------------
    |
    | Any MaxiEditor JavaScript option, applied to every <x-maxi-editor>, for
    | example ['theme' => 'auto', 'height' => '400px', 'statusBar' => true].
    |
    */

    'config' => [],

    /*
    |--------------------------------------------------------------------------
    | Scripts and styles
    |--------------------------------------------------------------------------
    |
    | @maxiEditorAssets loads the editor's script and stylesheet. 'local'
    | serves the files that come with this package from the route below, so
    | they always match the package version. 'cdn' loads them from jsDelivr.
    | If you bundle the npm package with Vite instead, leave out
    | @maxiEditorAssets.
    |
    */

    'assets' => [
        'source' => env('MAXI_EDITOR_ASSETS', 'local'),
        'route' => 'maxi-editor',
        'cdn' => 'https://cdn.jsdelivr.net/npm/maxi-editor@3/dist',
    ],

    /*
    |--------------------------------------------------------------------------
    | Image uploads (Livewire)
    |--------------------------------------------------------------------------
    |
    | Used by Livewire components with the WithMaxiEditorUploads trait.
    | Images are stored on this disk and directory, and the editor inserts
    | the disk's URL for them. The 'public' disk needs `php artisan
    | storage:link`. SVG is not allowed by default because SVG files can
    | contain scripts.
    |
    */

    'uploads' => [
        'disk' => env('MAXI_EDITOR_DISK', 'public'),
        'directory' => 'maxi-editor',
        'rules' => ['image', 'mimes:jpg,jpeg,png,gif,webp', 'max:5120'],
    ],

];
