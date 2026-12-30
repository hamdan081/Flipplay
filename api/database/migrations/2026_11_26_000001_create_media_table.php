<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('title')->unique();
            $table->string('type', 20)->index();
            $table->string('genre', 120)->nullable();
            $table->unsignedSmallInteger('release_year')->nullable();
            $table->decimal('rating', 3, 1)->nullable();
            $table->text('synopsis')->nullable();
            $table->string('image_url', 2048)->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
