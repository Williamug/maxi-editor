<?php

namespace Workbench\App\Providers;

use Illuminate\Support\ServiceProvider;
use Livewire\Livewire;
use Workbench\App\Livewire\EditPost;
use Workbench\App\Livewire\RawPost;

class WorkbenchServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Outside App\Livewire, so Livewire 3 needs the names to find them again
        Livewire::component('edit-post', EditPost::class);
        Livewire::component('raw-post', RawPost::class);
    }
}
