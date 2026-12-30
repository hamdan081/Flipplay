<?php
declare(strict_types=1);

namespace FlipPlay\Models;

class User
{
    private string $name;

    /** @var Media[] */
    private array $collection = [];

    public function __construct(string $name)
    {
        $this->name = trim($name);
    }

    public function getName(): string
    {
        return $this->name;
    }

    public function addToCollection(Media $media): bool
    {
        foreach ($this->collection as $item) {
            if (strcasecmp($item->getTitle(), $media->getTitle()) === 0) {
                return false;
            }
        }

        $this->collection[] = $media;
        return true;
    }

    /** @return Media[] */
    public function getCollection(): array
    {
        return $this->collection;
    }
}
