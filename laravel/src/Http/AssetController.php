<?php

namespace Williamug\MaxiEditor\Http;

use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Williamug\MaxiEditor\MaxiEditor;

class AssetController
{
    /** Serves the editor's built script and stylesheet from the package */
    public function __invoke(Request $request, string $file): BinaryFileResponse
    {
        abort_unless(array_key_exists($file, MaxiEditor::ASSETS), 404);

        $path = MaxiEditor::distPath($file);
        abort_unless(is_file($path), 404);

        // Versioned URLs (?id=hash) never change, so they can be cached for good
        $cache = $request->query('id')
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=3600';

        return response()->file($path, [
            'Content-Type' => MaxiEditor::ASSETS[$file],
            'Cache-Control' => $cache,
        ]);
    }
}
