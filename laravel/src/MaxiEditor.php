<?php

namespace Williamug\MaxiEditor;

use Illuminate\Support\HtmlString;

class MaxiEditor
{
    /** Files the asset route serves, from the package's dist/ folder */
    public const ASSETS = [
        'maxi-editor.min.js' => 'application/javascript; charset=utf-8',
        'maxi-editor.min.css' => 'text/css; charset=utf-8',
        'maxi-editor.min.js.map' => 'application/json; charset=utf-8',
        'maxi-editor.min.css.map' => 'application/json; charset=utf-8',
    ];

    public static function distPath(string $file = ''): string
    {
        return dirname(__DIR__, 2).'/dist'.($file !== '' ? '/'.$file : '');
    }

    /** URL of a built file, following config('maxi-editor.assets.source') */
    public static function assetUrl(string $file): string
    {
        if (config('maxi-editor.assets.source') === 'cdn') {
            return rtrim(config('maxi-editor.assets.cdn'), '/').'/'.$file;
        }

        $path = static::distPath($file);
        $version = is_file($path) ? substr(md5_file($path), 0, 12) : null;

        // Relative, like Livewire's own script, so a wrong APP_URL can't break it
        return route('maxi-editor.asset', ['file' => $file] + ($version ? ['id' => $version] : []), false);
    }

    /** The <link> and <script> tags for @maxiEditorAssets */
    public static function assets(): HtmlString
    {
        $css = e(static::assetUrl('maxi-editor.min.css'));
        $js = e(static::assetUrl('maxi-editor.min.js'));

        return new HtmlString(
            '<link rel="stylesheet" href="'.$css.'" data-navigate-track>'."\n"
            .'<script src="'.$js.'" defer data-navigate-once data-navigate-track></script>'
        );
    }
}
