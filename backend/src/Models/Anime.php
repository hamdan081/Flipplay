<?php
declare(strict_types=1);

namespace FlipPlay\Models;

class Anime extends Media
{
    private string $studio;

    public function __construct(
        string $title,
        string $genre,
        int $year,
        string $synopsis,
        float $rating,
        string $studio
    ) {
        parent::__construct($title, $genre, $year, $synopsis, $rating);
        $this->studio = trim($studio);
    }

    public function getCategory(): string
    {
        return 'Anime';
    }

    protected function getAdditionalInfo(): string
    {
        return 'Studio      : ' . $this->studio;
    }
}
