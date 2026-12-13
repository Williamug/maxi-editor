<?php

namespace Williamug\MaxiEditor\Tests;

use Livewire\LivewireServiceProvider;
use Orchestra\Testbench\TestCase as Orchestra;
use Williamug\MaxiEditor\MaxiEditorServiceProvider;

abstract class TestCase extends Orchestra
{
    protected function getPackageProviders($app): array
    {
        return [LivewireServiceProvider::class, MaxiEditorServiceProvider::class];
    }

    protected function defineEnvironment($app): void
    {
        $app['config']->set('app.key', 'base64:2fl+Ktvkfl+Fuz4Qp/A75G2RTiWVA/ZoKZvp6fiiM10=');
        $app['config']->set('filesystems.disks.public', [
            'driver' => 'local',
            'root' => sys_get_temp_dir().'/maxi-editor-tests/public',
            'url' => 'https://example.test/storage',
        ]);
    }

    /** The data-maxi-editor JSON of the first editor in some HTML */
    protected function editorConfig(string $html): array
    {
        preg_match('/data-maxi-editor="([^"]*)"/', $html, $match);
        $this->assertNotEmpty($match, 'No data-maxi-editor attribute in: '.$html);

        return json_decode(html_entity_decode($match[1], ENT_QUOTES), true, flags: JSON_THROW_ON_ERROR);
    }
}
