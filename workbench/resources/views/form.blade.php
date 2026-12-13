@extends('layout')
@section('content')
    <h1>Plain form</h1>
    @if (session('saved')) <div id="saved">{!! session('saved') !!}</div> @endif
    <form method="POST" action="/form">
        @csrf
        <label for="body">Body</label>
        <x-maxi-editor name="body" id="body" value="<p>Initial</p>" placeholder="Write…" required />
        @error('body') <p class="error">{{ $message }}</p> @enderror
        <button id="submit">Submit</button>
    </form>
@endsection
