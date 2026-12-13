<?php

namespace Workbench\App\Livewire;

use Livewire\Component;

/** The editor without the Blade component: a textarea in a wire:ignore wrapper */
class RawPost extends Component
{
    public string $body = '<p>Raw</p>';

    public function render()
    {
        return <<<'BLADE'
        <div>
            <h1>Raw textarea</h1>
            <div wire:ignore>
                <textarea wire:model.live="body" data-maxi-editor="minimal"></textarea>
            </div>
            <div id="raw-preview">{!! $body !!}</div>
            <button id="set" wire:click="$set('body', '<p>From server</p>')">Set</button>
        </div>
        BLADE;
    }
}
