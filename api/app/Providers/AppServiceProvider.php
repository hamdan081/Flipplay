<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        // Registrasi service tambahan dapat ditempatkan di sini.
    }

    public function boot(): void
    {
        // Konfigurasi aplikasi saat boot dapat ditempatkan di sini.
    }
}
