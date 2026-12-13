<?php

namespace Williamug\MaxiEditor\Tests;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\ViewErrorBag;

class EditorComponentTest extends TestCase
{
    public function test_it_renders_a_textarea_inside_a_wire_ignore_wrapper(): void
    {
        $html = Blade::render('<x-maxi-editor name="body" id="body" class="mt-4" style="max-width: 40rem" placeholder="Write…" required />');

        $this->assertStringContainsString('<div wire:ignore class="maxi-editor-field mt-4" style="max-width: 40rem;">', $html);
        $this->assertMatchesRegularExpression('/<textarea name="body" id="body" placeholder="Write…" required="required" data-maxi-editor="/', $html);
        $this->assertStringNotContainsString('data-maxi-uploads', $html);
        $this->assertSame(['preset' => 'full'], $this->editorConfig($html));
    }

    public function test_keys_and_visibility_go_on_the_wrapper(): void
    {
        $html = Blade::render('<x-maxi-editor name="b" wire:key="item-7" x-show="open" x-cloak />');

        $this->assertMatchesRegularExpression('/<div wire:ignore class="maxi-editor-field" wire:key="item-7" x-show="open" x-cloak="x-cloak">/', $html);
        $this->assertMatchesRegularExpression('/<textarea name="b" data-maxi-editor=/', $html);
    }

    public function test_the_value_is_escaped_inside_the_textarea(): void
    {
        $html = Blade::render('<x-maxi-editor name="body" :value="$value" />', ['value' => '<p>Hi</p></textarea><script>alert(1)</script>']);

        $this->assertStringContainsString('&lt;p&gt;Hi&lt;/p&gt;&lt;/textarea&gt;&lt;script&gt;', $html);
        $this->assertStringNotContainsString('<script>alert(1)', $html);
    }

    public function test_old_input_wins_after_a_failed_validation(): void
    {
        $this->app['session']->put('_old_input', ['body' => '<p>Old</p>', 'post' => ['body' => '<p>Nested</p>']]);
        $this->app['request']->setLaravelSession($this->app['session']->driver());

        $this->assertStringContainsString('&lt;p&gt;Old&lt;/p&gt;', Blade::render('<x-maxi-editor name="body" value="<p>New</p>" />'));
        $this->assertStringContainsString('&lt;p&gt;Nested&lt;/p&gt;', Blade::render('<x-maxi-editor name="post[body]" value="<p>New</p>" />'));
    }

    public function test_options_are_merged_in_order(): void
    {
        config()->set('maxi-editor.preset', 'minimal');
        config()->set('maxi-editor.config', ['theme' => 'auto', 'statusBar' => true, 'height' => '250px']);

        $html = Blade::render(
            '<x-maxi-editor name="b" :config="[\'statusBar\' => false, \'accentColor\' => \'#e11d48\']" height="400px" />'
        );

        $this->assertSame([
            'preset' => 'minimal',
            'theme' => 'auto',
            'statusBar' => false,
            'height' => '400px',
            'accentColor' => '#e11d48',
        ], $this->editorConfig($html));

        $html = Blade::render('<x-maxi-editor name="b" preset="full" :toolbar="[\'bold\', \'insertLink\']" theme="dark" />');
        $config = $this->editorConfig($html);
        $this->assertSame('full', $config['preset']);
        $this->assertSame(['bold', 'insertLink'], $config['toolbar']);
        $this->assertSame('dark', $config['theme']);
    }

    public function test_uploads_can_be_turned_on_outside_livewire(): void
    {
        $this->assertStringContainsString('data-maxi-uploads', Blade::render('<x-maxi-editor name="b" :uploads="true" />'));
    }

    public function test_the_assets_directive_points_at_versioned_local_files(): void
    {
        $html = Blade::render('@maxiEditorAssets');

        $this->assertMatchesRegularExpression('#<link rel="stylesheet" href="/maxi-editor/maxi-editor\.min\.css\?id=[a-f0-9]{12}"#', $html);
        $this->assertMatchesRegularExpression('#<script src="/maxi-editor/maxi-editor\.min\.js\?id=[a-f0-9]{12}" defer data-navigate-once#', $html);
    }

    public function test_the_assets_directive_can_use_the_cdn(): void
    {
        config()->set('maxi-editor.assets.source', 'cdn');

        $html = Blade::render('@maxiEditorAssets');

        $this->assertStringContainsString('href="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.css"', $html);
        $this->assertStringContainsString('src="https://cdn.jsdelivr.net/npm/maxi-editor@3/dist/maxi-editor.min.js"', $html);
    }

    public function test_the_asset_route_serves_only_the_built_files(): void
    {
        $this->get('/maxi-editor/maxi-editor.min.js?id=abc')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/javascript; charset=utf-8')
            ->assertHeader('Cache-Control', 'immutable, max-age=31536000, public');

        $this->get('/maxi-editor/maxi-editor.min.css')->assertOk()->assertHeader('Cache-Control', 'max-age=3600, public');

        $this->get('/maxi-editor/composer.json')->assertNotFound();
        $this->get('/maxi-editor/..%2Fcomposer.json')->assertNotFound();
        $this->get('/maxi-editor/../composer.json')->assertNotFound();
    }

    public function test_errors_bag_does_not_break_rendering(): void
    {
        view()->share('errors', new ViewErrorBag());

        $this->assertStringContainsString('<textarea', Blade::render('<x-maxi-editor name="b" />'));
    }
}
