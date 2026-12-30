<?php
declare(strict_types=1);

namespace FlipPlay\Models;

class Manga extends Media
{
    private string $author;
    private string $publisher;

    public function __construct(
        string $title,
        string $genre,
        int $year,
        string $synopsis,
        float $rating,
        string $author,
        string $publisher
    ) {
        parent::__construct($title, $genre, $year, $synopsis, $rating);
        $this->author = trim($author);
        $this->publisher = trim($publisher);
    }

    public function getCategory(): string
    {
        return 'Manga';
    }

    protected function getAdditionalInfo(): string
    {
        return 'Penulis     : ' . $this->author . "\nPenerbit    : " . $this->publisher;
    }
}
