<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddMediaToCollectionRequest;
use App\Http\Resources\UserResource;
use App\Models\Media;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class UserCollectionController extends Controller
{
    /** POST /api/users/{user}/collection — menambahkan media ke koleksi (attach). */
    public function store(AddMediaToCollectionRequest $request, User $user)
    {
        return DB::transaction(function () use ($request, $user) {
            // Mengunci baris user selama transaksi agar request bersamaan tidak menambah relasi ganda.
            $lockedUser = User::query()
                ->whereKey($user->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $media = Media::query()->findOrFail($request->integer('media_id'));

            if ($lockedUser->media()->whereKey($media->getKey())->exists()) {
                return response()->json([
                    'message' => 'Media tersebut sudah ada di koleksi pengguna.',
                ], 409);
            }

            $lockedUser->media()->attach($media->getKey());

            return (new UserResource($lockedUser->load('media')))
                ->additional(['message' => 'Media berhasil ditambahkan ke koleksi.']);
        });
    }

    /** DELETE /api/users/{user}/collection/{media} — menghapus relasi (detach). */
    public function destroy(User $user, Media $media)
    {
        $detached = $user->media()->detach($media->getKey());

        if ($detached === 0) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi pengguna tersebut.',
            ], 404);
        }

        return (new UserResource($user->load('media')))
            ->additional(['message' => 'Media berhasil dihapus dari koleksi.']);
    }
}
