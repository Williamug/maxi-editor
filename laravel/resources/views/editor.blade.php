@php
    $wrapperAttributes = $attributes->only(['class', 'style']);
    $textareaAttributes = $attributes->except(['class', 'style']);
    $wireModel = $attributes->whereStartsWith('wire:model')->first();
@endphp
<div wire:ignore {{ $wrapperAttributes->merge(['class' => 'maxi-editor-field']) }}>
    <textarea {{ $textareaAttributes }} data-maxi-editor="{{ $editorConfig() }}" @if ($usesLivewireUploads()) data-maxi-uploads @endif>{{ $initialValue($attributes->get('name'), $wireModel) }}</textarea>
</div>
