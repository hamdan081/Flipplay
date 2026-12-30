<?php

namespace Database\Seeders;

use App\Models\Media;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(CreatorSeeder::class);

        $users = collect([
            ['name' => 'Alice', 'email' => 'alice@flipplay.test'],
            ['name' => 'Bima', 'email' => 'bima@flipplay.test'],
            ['name' => 'Citra', 'email' => 'citra@flipplay.test'],
        ])->map(function (array $data) {
            return User::firstOrCreate(
                ['email' => $data['email']],
                [
                    'name' => $data['name'],
                    'password' => 'password',
                ]
            );
        });

        $mediaItems = [
            [
                'title' => 'Frieren: Beyond Journey\'s End',
                'type' => 'anime',
                'genre' => 'Adventure, Drama, Fantasy',
                'release_year' => 2023,
                'rating' => 9.3,
                'synopsis' => 'Seorang penyihir elf melanjutkan perjalanan setelah petualangan bersama kelompok pahlawan berakhir.',
                'metadata' => ['studio' => 'Madhouse'],
            ],
            [
                'title' => 'Attack on Titan',
                'type' => 'anime',
                'genre' => 'Action, Drama, Fantasy',
                'release_year' => 2013,
                'rating' => 9.1,
                'synopsis' => 'Manusia bertahan hidup di balik tembok besar untuk melindungi diri dari para Titan.',
                'metadata' => ['studio' => 'MAPPA'],
            ],
            [
                'title' => 'Solo Leveling',
                'type' => 'anime',
                'genre' => 'Action, Fantasy',
                'release_year' => 2024,
                'rating' => 8.7,
                'synopsis' => 'Pemburu dengan peringkat terendah memperoleh kemampuan untuk berkembang tanpa batas.',
                'metadata' => ['studio' => 'A-1 Pictures'],
            ],
            [
                'title' => 'The Glory',
                'type' => 'drama',
                'genre' => 'Drama, Thriller',
                'release_year' => 2022,
                'rating' => 8.9,
                'synopsis' => 'Seorang perempuan merancang balas dendam terhadap orang-orang yang merundungnya.',
                'metadata' => ['country' => 'South Korea', 'network' => 'Netflix'],
            ],
            [
                'title' => 'Queen of Tears',
                'type' => 'drama',
                'genre' => 'Romance, Drama',
                'release_year' => 2024,
                'rating' => 8.2,
                'synopsis' => 'Pasangan suami istri menghadapi krisis rumah tangga dan menemukan kembali hubungan mereka.',
                'metadata' => ['country' => 'South Korea', 'network' => 'tvN'],
            ],
            [
                'title' => 'One Piece',
                'type' => 'manga',
                'genre' => 'Adventure, Fantasy',
                'release_year' => 1997,
                'rating' => 9.5,
                'synopsis' => 'Monkey D. Luffy berlayar bersama kru untuk mencari harta karun legendaris One Piece.',
                'metadata' => ['author' => 'Eiichiro Oda', 'publisher' => 'Shueisha'],
            ],
            [
                'title' => 'Blue Lock',
                'type' => 'manga',
                'genre' => 'Sports, Drama',
                'release_year' => 2018,
                'rating' => 8.4,
                'synopsis' => 'Para striker muda bersaing dalam program pelatihan untuk menciptakan penyerang terbaik Jepang.',
                'metadata' => ['author' => 'Muneyuki Kaneshiro', 'publisher' => 'Kodansha'],
            ],
        ];

        $media = collect($mediaItems)->map(function (array $attributes) {
            return Media::firstOrCreate(
                ['title' => $attributes['title']],
                $attributes
            );
        });

        // Data relasi awal agar endpoint koleksi bisa langsung didemokan.
        $users[0]->media()->syncWithoutDetaching([$media[0]->id, $media[3]->id]);
        $users[1]->media()->syncWithoutDetaching([$media[1]->id, $media[5]->id]);
        $users[2]->media()->syncWithoutDetaching([$media[2]->id, $media[4]->id, $media[6]->id]);
    }
}
