<?php

namespace Williamug\MaxiEditor;

use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\ServiceProvider;
use Williamug\MaxiEditor\Http\AssetController;
use Williamug\MaxiEditor\View\Components\Editor;

class MaxiEditorServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->mergeConfigFrom(__DIR__.'/../config/maxi-editor.php', 'maxi-editor');
    }

    public function boot(): void
    {
        $this->loadViewsFrom(__DIR__.'/../resources/views', 'maxi-editor');

        Blade::component('maxi-editor', Editor::class);
        Blade::directive('maxiEditorAssets', fn () => '<?php echo \\Williamug\\MaxiEditor\\MaxiEditor::assets(); ?>');

        if (! $this->app->routesAreCached()) {
            Route::get(trim(config('maxi-editor.assets.route', 'maxi-editor'), '/').'/{file}', AssetController::class)
                ->where('file', '[A-Za-z0-9.\-]+')
                ->name('maxi-editor.asset');
        }

        if ($this->app->runningInConsole()) {
            $this->publishes([
                __DIR__.'/../config/maxi-editor.php' => config_path('maxi-editor.php'),
            ], 'maxi-editor-config');

            $this->publishes([
                __DIR__.'/../resources/views' => resource_path('views/vendor/maxi-editor'),
            ], 'maxi-editor-views');
        }
    }
}
