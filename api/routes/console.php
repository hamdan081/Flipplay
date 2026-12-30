<?php

use Illuminate\Support\Facades\Artisan;

Artisan::command('flipplay:about', function () {
    $this->info('FlipPlay Laravel 12 REST API — Demo Modul 4.');
})->purpose('Menampilkan informasi API FlipPlay.');
