@php
    // These belong on the outermost element: styling, Livewire's keyed
    // diffing in loops, and showing or hiding the whole editor
    $wrapperOnly = ['class', 'style', 'wire:key', 'x-show', 'x-cloak'];
    $wrapperAttributes = $attributes->only($wrapperOnly);
    $textareaAttributes = $attributes->except($wrapperOnly);
    $wireModel = $attributes->whereStartsWith('wire:model')->first();
@endphp
<div wire:ignore {{ $wrapperAttributes->merge(['class' => 'maxi-editor-field']) }}>
    <textarea {{ $textareaAttributes }} data-maxi-editor="{{ $editorConfig() }}" @if ($usesLivewireUploads()) data-maxi-uploads @endif>{{ $initialValue($attributes->get('name'), $wireModel) }}</textarea>
</div>
