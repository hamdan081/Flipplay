<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        // Role ditetapkan langsung pada instance model karena role sengaja tidak ada di $fillable.
        $creator = User::firstOrNew(['email' => 'creator@flipplay.test']);
        $creator->name = 'FlipPlay Creator';
        $creator->password = 'password';
        $creator->role = 'creator';
        $creator->save();
    }
}
