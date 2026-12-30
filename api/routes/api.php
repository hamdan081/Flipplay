<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\MediaController;
use App\Http\Controllers\Api\UserCollectionController;
use App\Http\Controllers\Api\UserController;
use Illuminate\Support\Facades\Route;

// Public & Protected Auth Routes
Route::prefix('auth')->group(function () {
    // Public auth endpoints
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);

    // Protected auth endpoints (semua user login)
    Route::middleware('auth:api')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

// Public Catalog Routes (read-only)
Route::apiResource('media', MediaController::class)
    ->only(['index', 'show'])
    ->parameters(['media' => 'media']);

// Protected Routes (wajib membawa Bearer Token JWT yang valid)
Route::middleware('auth:api')->group(function () {
    // User & Koleksi (dapat diakses role user maupun creator)
    Route::get('/users', [UserController::class, 'index']);
    Route::get('/users/{user}', [UserController::class, 'show']);

    Route::post('/users/{user}/collection', [UserCollectionController::class, 'store']);
    Route::delete('/users/{user}/collection/{media}', [UserCollectionController::class, 'destroy']);

    // Creator Studio — seluruh operasi CRUD konten hanya untuk role creator
    Route::prefix('creator')
        ->middleware('role:creator')
        ->group(function () {
            Route::apiResource('media', MediaController::class)
                ->parameters(['media' => 'media']);
        });
});
