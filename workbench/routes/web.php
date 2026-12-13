<?php

// Loaded by Testbench with the 'web' middleware group (testbench.yaml: discovers.web)

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;

Route::view('/post', 'post');
Route::get('/uploads/{path}', fn (string $path) => Storage::disk('public')->response($path))->where('path', '.*');
Route::view('/raw', 'raw');
Route::view('/alpine', 'alpine');
Route::view('/form', 'form');
Route::post('/form', function (Request $request) {
    $request->validate(['body' => 'required|min:20']);

    return redirect('/form')->with('saved', $request->input('body'));
});
