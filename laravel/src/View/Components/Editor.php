<?php

namespace Williamug\MaxiEditor\View\Components;

use Illuminate\Contracts\View\View;
use Illuminate\View\Component;
use Williamug\MaxiEditor\WithMaxiEditorUploads;

/**
 * <x-maxi-editor wire:model="body" />
 * <x-maxi-editor name="body" :value="$post->body" preset="minimal" />
 *
 * Renders a textarea that the editor's script turns into an editor, inside a
 * wire:ignore wrapper so Livewire's re-renders leave the editor alone.
 * Every attribute you pass (wire:model, name, id, placeholder, required...)
 * goes on the textarea, except class, style, wire:key, x-show and x-cloak,
 * which go on the wrapper.
 */
class Editor extends Component
{
    public function __construct(
        public ?string $value = null,
        public ?string $preset = null,
        public ?array $toolbar = null,
        public ?array $config = null,
        public ?string $height = null,
        public ?string $theme = null,
        public ?bool $uploads = null,
    ) {
    }

    /** The JSON configuration for the data-maxi-editor attribute */
    public function editorConfig(): string
    {
        $config = array_merge(
            ['preset' => $this->preset ?? config('maxi-editor.preset', 'full')],
            config('maxi-editor.config', []),
            $this->config ?? [],
            array_filter([
                'toolbar' => $this->toolbar,
                'height' => $this->height,
                'theme' => $this->theme,
            ], fn ($value) => $value !== null),
        );

        return json_encode($config, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    }

    /** Upload images through Livewire when the component uses the trait */
    public function usesLivewireUploads(): bool
    {
        if ($this->uploads !== null) {
            return $this->uploads;
        }

        $component = static::currentLivewireComponent();

        return $component !== null
            && in_array(WithMaxiEditorUploads::class, class_uses_recursive($component), true);
    }

    /**
     * Initial content: the Livewire property for wire:model (Livewire keeps it
     * in step from then on), otherwise old() input after a failed validation,
     * then the value attribute.
     */
    public function initialValue(?string $name = null, ?string $wireModel = null): string
    {
        if ($wireModel !== null && $wireModel !== '') {
            $component = static::currentLivewireComponent();
            $value = $component !== null ? data_get($component, $wireModel) : null;

            return is_string($value) ? $value : '';
        }

        if ($name !== null && $name !== '' && function_exists('old')) {
            return (string) old(str_replace(['[', ']'], ['.', ''], $name), $this->value);
        }

        return (string) $this->value;
    }

    /** The Livewire component being rendered, if any (Livewire 3 and 4) */
    protected static function currentLivewireComponent(): ?object
    {
        if (! class_exists(\Livewire\Livewire::class)) {
            return null;
        }

        // Livewire::current() returns false outside a component
        $component = \Livewire\Livewire::current();

        return is_object($component) ? $component : null;
    }

    public function render(): View
    {
        return view('maxi-editor::editor');
    }
}
