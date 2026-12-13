<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>MaxiEditor workbench</title>
    @maxiEditorAssets
    @livewireStyles
</head>
<body style="font-family: system-ui, sans-serif; max-width: 900px; margin: 24px auto;">
    <nav><a href="/post" wire:navigate>Post</a> · <a href="/raw" wire:navigate>Raw</a> · <a href="/form">Form</a> · <a href="/alpine">Alpine</a></nav>
    @yield('content')
    @livewireScripts
</body>
</html>
