<?php
declare(strict_types=1);

require_once __DIR__ . '/src/Models/Media.php';
require_once __DIR__ . '/src/Models/Anime.php';
require_once __DIR__ . '/src/Models/Manga.php';
require_once __DIR__ . '/src/Models/DramaAsia.php';
require_once __DIR__ . '/src/Models/User.php';
require_once __DIR__ . '/src/Services/Library.php';

use FlipPlay\Models\Anime;
use FlipPlay\Models\DramaAsia;
use FlipPlay\Models\Manga;
use FlipPlay\Models\Media;
use FlipPlay\Models\User;
use FlipPlay\Services\Library;

function printLine(): void
{
    echo str_repeat('=', 58) . PHP_EOL;
}

function ask(string $question): string
{
    echo $question;
    $value = fgets(STDIN);

    return $value === false ? '' : trim($value);
}

function showMediaList(array $mediaList): void
{
    if (count($mediaList) === 0) {
        echo "Belum ada media yang ditemukan.\n";
        return;
    }

    foreach ($mediaList as $index => $media) {
        /** @var Media $media */
        printf(
            "%d. [%s] %s (%d) - Rating %.1f/10\n",
            $index + 1,
            $media->getCategory(),
            $media->getTitle(),
            $media->getYear(),
            $media->getRating()
        );
    }
}

function addMediaFromInput(Library $library): void
{
    echo "\nPilih kategori media:\n";
    echo "1. Anime\n2. Manga\n3. Drama Asia\n";
    $categoryChoice = ask("Pilihan: ");

    $title = ask("Judul: ");
    $genre = ask("Genre: ");
    $yearInput = ask("Tahun rilis: ");
    $synopsis = ask("Sinopsis singkat: ");
    $ratingInput = ask("Rating (0-10): ");

    if (!ctype_digit($yearInput) || !is_numeric($ratingInput)) {
        echo "Tahun atau rating tidak valid.\n";
        return;
    }

    $year = (int) $yearInput;
    $rating = (float) $ratingInput;

    try {
        if ($categoryChoice === '1') {
            $studio = ask("Studio animasi: ");
            $media = new Anime($title, $genre, $year, $synopsis, $rating, $studio);
        } elseif ($categoryChoice === '2') {
            $author = ask("Penulis: ");
            $publisher = ask("Penerbit/platform: ");
            $media = new Manga($title, $genre, $year, $synopsis, $rating, $author, $publisher);
        } elseif ($categoryChoice === '3') {
            $country = ask("Negara: ");
            $network = ask("Platform/stasiun TV: ");
            $media = new DramaAsia($title, $genre, $year, $synopsis, $rating, $country, $network);
        } else {
            echo "Kategori tidak tersedia.\n";
            return;
        }

        if ($library->addMedia($media)) {
            echo "Media berhasil ditambahkan ke library FlipPlay.\n";
        } else {
            echo "Media dengan judul tersebut sudah ada.\n";
        }
    } catch (InvalidArgumentException $error) {
        echo "Gagal menambahkan media: " . $error->getMessage() . "\n";
    }
}

// Membuat library dan mengisi data awal untuk simulasi demo.
$library = new Library();

$library->addMedia(new Anime(
    'Attack on Titan',
    'Action, Fantasy',
    2013,
    'Umat manusia bertahan di balik tembok besar dari ancaman Titan.',
    9.0,
    'Wit Studio / MAPPA'
));

$library->addMedia(new Anime(
    'Jujutsu Kaisen',
    'Action, Supernatural',
    2020,
    'Yuji Itadori terlibat dalam dunia penyihir dan kutukan.',
    8.8,
    'MAPPA'
));

$library->addMedia(new Manga(
    'The Greatest Estate Developer',
    'Fantasy, Comedy',
    2021,
    'Seorang mahasiswa teknik membangun wilayah kerajaan dengan ilmu modern.',
    8.6,
    'BK_Moon',
    'Naver Webtoon'
));

$library->addMedia(new DramaAsia(
    'Queen of Tears',
    'Romance, Drama',
    2024,
    'Pasangan suami istri menghadapi masalah rumah tangga dan menemukan kembali cinta.',
    8.3,
    'Korea Selatan',
    'tvN / Netflix'
));

$library->addMedia(new DramaAsia(
    'The Untamed',
    'Fantasy, Mystery',
    2019,
    'Dua pendekar mengungkap misteri dan rahasia dunia kultivasi.',
    8.8,
    'Tiongkok',
    'Tencent Video'
));

$user = new User('Alice');

do {
    printLine();
    echo "                 FLIPPLAY BACKEND DEMO\n";
    printLine();
    echo "Pengguna aktif: " . $user->getName() . PHP_EOL;
    echo "Jumlah media di library: " . count($library->getAllMedia()) . PHP_EOL;
    echo "\n";
    echo "1. Tampilkan semua media\n";
    echo "2. Cari media berdasarkan judul\n";
    echo "3. Lihat detail media\n";
    echo "4. Tambahkan media ke library\n";
    echo "5. Tambahkan media ke koleksi pengguna\n";
    echo "6. Tampilkan koleksi pengguna\n";
    echo "0. Keluar\n";
    printLine();

    $choice = ask("Masukkan pilihan: ");

    switch ($choice) {
        case '1':
            echo "\nDAFTAR MEDIA FLIPPLAY\n";
            printLine();
            showMediaList($library->getAllMedia());
            break;

        case '2':
            $keyword = ask("Masukkan judul yang dicari: ");
            echo "\nHASIL PENCARIAN\n";
            printLine();
            showMediaList($library->searchByTitle($keyword));
            break;

        case '3':
            $title = ask("Masukkan judul media: ");
            $media = $library->findByExactTitle($title);

            if ($media === null) {
                echo "Media tidak ditemukan.\n";
            } else {
                echo "\nDETAIL MEDIA\n";
                printLine();
                echo $media->getDetails() . PHP_EOL;
            }
            break;

        case '4':
            addMediaFromInput($library);
            break;

        case '5':
            $title = ask("Judul media yang ingin ditambahkan ke koleksi: ");
            $media = $library->findByExactTitle($title);

            if ($media === null) {
                echo "Media tidak ditemukan di library.\n";
            } elseif ($user->addToCollection($media)) {
                echo "Media berhasil masuk ke koleksi " . $user->getName() . ".\n";
            } else {
                echo "Media tersebut sudah ada di koleksi pengguna.\n";
            }
            break;

        case '6':
            echo "\nKOLEKSI " . strtoupper($user->getName()) . "\n";
            printLine();
            showMediaList($user->getCollection());
            break;

        case '0':
            echo "Terima kasih telah menggunakan FlipPlay.\n";
            break;

        default:
            echo "Pilihan tidak tersedia. Silakan coba lagi.\n";
    }

    echo PHP_EOL;
} while ($choice !== '0');
