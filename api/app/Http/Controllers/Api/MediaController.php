<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use App\Http\Resources\MediaResource;
use App\Models\Media;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaController extends Controller
{
    /** GET /api/media & GET /api/creator/media — daftar media dengan pencarian, filter, dan pagination. */
    public function index(Request $request)
    {
        $perPage = min(max((int) $request->query('per_page', 12), 1), 100);

        $media = Media::query()
            ->with('users')
            ->when($request->filled('search'), function ($query) use ($request) {
                $keyword = trim((string) $request->query('search'));
                $query->where('title', 'like', "%{$keyword}%");
            })
            ->when($request->filled('type'), function ($query) use ($request) {
                $query->where('type', $request->query('type'));
            })
            ->orderByDesc('id')
            ->paginate($perPage)
            ->withQueryString();

        return MediaResource::collection($media);
    }

    /** GET /api/media/{media} & GET /api/creator/media/{media} — detail media. */
    public function show(Media $media): MediaResource
    {
        return new MediaResource($media->load('users'));
    }

    /** POST /api/creator/media — membuat media baru dengan dukungan upload thumbnail ke disk public. */
    public function store(StoreMediaRequest $request)
    {
        $validated = $request->validated();

        if ($request->hasFile('file_path')) {
            $validated['file_path'] = $request->file('file_path')->store('media', 'public');
        } else {
            unset($validated['file_path']);
        }

        $media = Media::create($validated);

        return (new MediaResource($media->load('users')))
            ->response()
            ->setStatusCode(201);
    }

    /** PATCH /api/creator/media/{media} — memperbarui media dan mengganti thumbnail bila diunggah. */
    public function update(UpdateMediaRequest $request, Media $media): MediaResource
    {
        $validated = $request->validated();

        if ($request->hasFile('file_path')) {
            if ($media->file_path) {
                Storage::disk('public')->delete($media->file_path);
            }
            $validated['file_path'] = $request->file('file_path')->store('media', 'public');
        } else {
            unset($validated['file_path']);
        }

        $media->update($validated);

        return new MediaResource($media->refresh()->load('users'));
    }

    /** DELETE /api/creator/media/{media} — menghapus media beserta file thumbnail di disk public. */
    public function destroy(Media $media): JsonResponse
    {
        $title = $media->title;

        if ($media->file_path) {
            Storage::disk('public')->delete($media->file_path);
        }

        $media->delete();

        return response()->json([
            'message' => "Media '{$title}' berhasil dihapus.",
        ], 200);
    }
}
