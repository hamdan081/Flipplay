<?php
declare(strict_types=1);

namespace FlipPlay\Models;

class DramaAsia extends Media
{
    private string $country;
    private string $network;

    public function __construct(
        string $title,
        string $genre,
        int $year,
        string $synopsis,
        float $rating,
        string $country,
        string $network
    ) {
        parent::__construct($title, $genre, $year, $synopsis, $rating);
        $this->country = trim($country);
        $this->network = trim($network);
    }

    public function getCategory(): string
    {
        return 'Drama Asia';
    }

    protected function getAdditionalInfo(): string
    {
        return 'Negara      : ' . $this->country . "\nPlatform    : " . $this->network;
    }
}
