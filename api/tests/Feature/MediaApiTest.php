<?php

namespace Tests\Feature;

use App\Models\Media;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MediaApiTest extends TestCase
{
    use RefreshDatabase;

    private function createUserWithRole(string $email, string $role = 'user'): User
    {
        $user = new User([
            'name' => ucfirst($role).' Test',
            'email' => $email,
            'password' => 'password',
        ]);
        $user->role = $role;
        $user->save();

        return $user;
    }

    private function getTokenFor(string $email, string $password = 'password'): string
    {
        $response = $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => $password,
        ])->assertOk();

        return $response->json('token');
    }

    public function test_register_always_assigns_default_user_role(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'New Member',
            'email' => 'member@flipplay.test',
            'password' => 'secret123',
            'role' => 'creator',
        ])->assertCreated()
          ->assertJsonPath('user.role', 'user');

        $this->assertDatabaseHas('users', [
            'email' => 'member@flipplay.test',
            'role' => 'user',
        ]);
    }

    public function test_login_me_and_logout_invalidate_jwt_token(): void
    {
        $this->createUserWithRole('alice@flipplay.test', 'user');
        $token = $this->getTokenFor('alice@flipplay.test');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('user.email', 'alice@flipplay.test');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/auth/logout')
            ->assertOk();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_protected_routes_reject_unauthenticated_requests(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
        $this->getJson('/api/users')->assertUnauthorized();
        $this->getJson('/api/creator/media')->assertUnauthorized();
        $this->postJson('/api/creator/media', [
            'title' => 'No Token Anime',
            'type' => 'anime',
        ])->assertUnauthorized();
    }

    public function test_regular_user_is_forbidden_from_creator_studio(): void
    {
        $this->createUserWithRole('user@flipplay.test', 'user');
        $token = $this->getTokenFor('user@flipplay.test');
        $media = Media::create(['title' => 'Sample Media', 'type' => 'anime']);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/creator/media')
            ->assertForbidden();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson('/api/creator/media', [
                'title' => 'Blocked Media',
                'type' => 'anime',
            ])->assertForbidden();

        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson("/api/creator/media/{$media->id}")
            ->assertForbidden();
    }

    public function test_creator_can_crud_media_with_thumbnail_upload(): void
    {
        Storage::fake('public');

        $this->createUserWithRole('creator@flipplay.test', 'creator');
        $token = $this->getTokenFor('creator@flipplay.test');

        $file = UploadedFile::fake()->image('cover.jpg', 600, 800);

        $createResponse = $this->withHeader('Authorization', "Bearer {$token}")
            ->post('/api/creator/media', [
                'title' => 'Test Anime Upload',
                'type' => 'anime',
                'genre' => 'Action',
                'release_year' => 2025,
                'rating' => 8.5,
                'file_path' => $file,
            ], ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('data.title', 'Test Anime Upload');

        $storedPath = $createResponse->json('data.file_path');
        $mediaId = $createResponse->json('data.id');

        $this->assertNotNull($storedPath);
        Storage::disk('public')->assertExists($storedPath);

        // Katalog publik dapat melihat media yang baru dibuat
        $this->getJson('/api/media')
            ->assertOk()
            ->assertJsonFragment(['title' => 'Test Anime Upload']);

        // Creator dapat menghapus media dan file ikut terhapus
        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson("/api/creator/media/{$mediaId}")
            ->assertOk();

        Storage::disk('public')->assertMissing($storedPath);
    }

    public function test_creator_upload_rejects_invalid_file_type(): void
    {
        Storage::fake('public');

        $this->createUserWithRole('creator@flipplay.test', 'creator');
        $token = $this->getTokenFor('creator@flipplay.test');

        $invalidFile = UploadedFile::fake()->create('script.pdf', 100, 'application/pdf');

        $this->withHeader('Authorization', "Bearer {$token}")
            ->post('/api/creator/media', [
                'title' => 'Invalid File Anime',
                'type' => 'anime',
                'file_path' => $invalidFile,
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['file_path']);
    }

    public function test_authenticated_user_can_attach_and_detach_media_from_collection(): void
    {
        $user = $this->createUserWithRole('collector@flipplay.test', 'user');
        $token = $this->getTokenFor('collector@flipplay.test');
        $media = Media::create(['title' => 'Test Media', 'type' => 'anime']);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/users/{$user->id}/collection", [
                'media_id' => $media->id,
            ])->assertOk()
              ->assertJsonPath('data.media.0.id', $media->id);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->postJson("/api/users/{$user->id}/collection", [
                'media_id' => $media->id,
            ])->assertStatus(409);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->deleteJson("/api/users/{$user->id}/collection/{$media->id}")
            ->assertOk();
    }
}
