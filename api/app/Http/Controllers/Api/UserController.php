<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;

class UserController extends Controller
{
    /** GET /api/users — daftar pengguna untuk kebutuhan demo koleksi. */
    public function index()
    {
        return UserResource::collection(
            User::query()->withCount('media')->orderBy('id')->get()
        );
    }

    /** GET /api/users/{user} — detail pengguna beserta koleksi medianya. */
    public function show(User $user): UserResource
    {
        return new UserResource($user->load('media'));
    }
}
