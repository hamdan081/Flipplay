<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'application' => 'FlipPlay REST API',
        'version' => '1.0.0',
        'api' => '/api',
        'health' => '/up',
    ]);
});
