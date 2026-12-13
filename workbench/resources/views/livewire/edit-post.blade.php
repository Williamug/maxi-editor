<div>
    <h1>Edit post</h1>
    <section id="deferred">
        <x-maxi-editor wire:model="body" id="body" />
        @error('body') <p class="error" style="color:red">{{ $message }}</p> @enderror
        <button id="save" wire:click="save">Save</button>
        <button id="clear" wire:click="clear">Clear</button>
        <button id="set" wire:click="$set('body', '<p>Set by <em>server</em></p>')">Set from server</button>
        <button id="rerender" wire:click="$refresh">Re-render</button>
        <p>Renders: <span id="renders">{{ $renders }}</span></p>
        <div id="saved">{!! $saved !!}</div>
    </section>

    <section id="live-section">
        <x-maxi-editor wire:model.live="live" id="live" preset="minimal" />
        <div id="live-preview">{!! $live !!}</div>
    </section>

    <section id="blur-section">
        {{-- Livewire 3 sends on blur with .blur; Livewire 4 needs .live.blur --}}
        @if (str_starts_with(\Composer\InstalledVersions::getPrettyVersion('livewire/livewire'), 'v3'))
            <x-maxi-editor wire:model.blur="blur" id="blur" preset="minimal" />
        @else
            <x-maxi-editor wire:model.live.blur="blur" id="blur" preset="minimal" />
        @endif
        <div id="blur-preview">{!! $blur !!}</div>
        <input id="other" placeholder="somewhere else">
    </section>

    <section id="toggle-section">
        <button id="toggle" wire:click="$toggle('show')">Toggle</button>
        @if ($show)
            <x-maxi-editor wire:model="live" id="toggled" preset="minimal" wire:key="toggled" />
        @else
            <p id="hidden-note">Editor hidden</p>
        @endif
        <p id="after-toggle">After toggle</p>
    </section>
</div>
