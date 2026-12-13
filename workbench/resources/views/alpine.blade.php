<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Alpine</title>
    @maxiEditorAssets
    @livewireStyles
</head>
<body>
    {{-- Alpine comes with Livewire's script; no Livewire component on this page --}}
    <div x-data="{ body: '<p>Alpine <em>start</em></p>' }">
        <textarea x-model="body" data-maxi-editor="minimal"></textarea>
        <div id="alpine-preview" x-html="body"></div>
        <button id="reset" x-on:click="body = '<p>Reset by Alpine</p>'">Reset</button>
    </div>
    @livewireScripts
</body>
</html>
