<?php

namespace Workbench\App\Livewire;

use Livewire\Component;
use Williamug\MaxiEditor\WithMaxiEditorUploads;

class EditPost extends Component
{
    use WithMaxiEditorUploads;

    public string $body = '<p>Hello <strong>Livewire</strong></p>';

    public string $live = '<p>Live</p>';

    public string $blur = '<p>Blur</p>';

    public bool $show = true;

    public int $renders = 0;

    public ?string $saved = null;

    public function save(): void
    {
        $this->validate(['body' => 'required|string|min:10']);
        $this->saved = $this->body;
    }

    public function clear(): void
    {
        $this->body = '';
    }

    public function render()
    {
        $this->renders++;

        return view('livewire.edit-post');
    }
}
