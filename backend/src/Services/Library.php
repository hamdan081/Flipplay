<?php
declare(strict_types=1);

namespace FlipPlay\Services;

use FlipPlay\Models\Media;

class Library
{
    /** @var Media[] */
    private array $mediaList = [];

    public function addMedia(Media $media): bool
    {
        if ($this->findByExactTitle($media->getTitle()) !== null) {
            return false;
        }

        $this->mediaList[] = $media;
        return true;
    }

    /** @return Media[] */
    public function getAllMedia(): array
    {
        return $this->mediaList;
    }

    /** @return Media[] */
    public function searchByTitle(string $keyword): array
    {
        $keyword = strtolower(trim($keyword));

        if ($keyword === '') {
            return [];
        }

        return array_values(array_filter(
            $this->mediaList,
            static fn (Media $media): bool =>
                strpos(strtolower($media->getTitle()), $keyword) !== false
        ));
    }

    public function findByExactTitle(string $title): ?Media
    {
        foreach ($this->mediaList as $media) {
            if (strcasecmp($media->getTitle(), trim($title)) === 0) {
                return $media;
            }
        }

        return null;
    }

    /** @return Media[] */
    public function getByCategory(string $category): array
    {
        return array_values(array_filter(
            $this->mediaList,
            static fn (Media $media): bool =>
                strcasecmp($media->getCategory(), trim($category)) === 0
        ));
    }
}
