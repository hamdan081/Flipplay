<?php
declare(strict_types=1);

namespace FlipPlay\Models;

/**
 * Class induk untuk seluruh jenis media di FlipPlay.
 * Property dibuat private agar data tidak diubah langsung dari luar class.
 */
abstract class Media
{
    private string $title;
    private string $genre;
    private int $year;
    private string $synopsis;
    private float $rating;

    public function __construct(
        string $title,
        string $genre,
        int $year,
        string $synopsis,
        float $rating
    ) {
        $title = trim($title);
        if ($title === '') {
            throw new \InvalidArgumentException('Judul media tidak boleh kosong.');
        }

        if ($rating < 0 || $rating > 10) {
            throw new \InvalidArgumentException('Rating harus berada pada rentang 0 sampai 10.');
        }

        $this->title = $title;
        $this->genre = trim($genre);
        $this->year = $year;
        $this->synopsis = trim($synopsis);
        $this->rating = $rating;
    }

    public function getTitle(): string
    {
        return $this->title;
    }

    public function getGenre(): string
    {
        return $this->genre;
    }

    public function getYear(): int
    {
        return $this->year;
    }

    public function getSynopsis(): string
    {
        return $this->synopsis;
    }

    public function getRating(): float
    {
        return $this->rating;
    }

    abstract public function getCategory(): string;

    abstract protected function getAdditionalInfo(): string;

    public function getDetails(): string
    {
        return sprintf(
            "Judul       : %s\nKategori    : %s\nGenre       : %s\nTahun       : %d\nRating      : %.1f/10\n%s\nSinopsis    : %s",
            $this->title,
            $this->getCategory(),
            $this->genre,
            $this->year,
            $this->rating,
            $this->getAdditionalInfo(),
            $this->synopsis
        );
    }
}
