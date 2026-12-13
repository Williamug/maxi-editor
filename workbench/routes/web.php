<?php

// Loaded by Testbench with the 'web' middleware group (testbench.yaml: discovers.web)

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::view('/post', 'post');
Route::view('/raw', 'raw');
Route::view('/alpine', 'alpine');
Route::view('/form', 'form');
Route::post('/form', function (Request $request) {
    $request->validate(['body' => 'required|min:20']);

    return redirect('/form')->with('saved', $request->input('body'));
});
