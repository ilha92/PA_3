<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'slug',
    'title',
    'release_year',
    'developer',
    'genres',
    'cover_url',
    'background_url',
    'rating',
    'summary',
])]
class Game extends Model
{
    public function ratings(): HasMany
    {
        return $this->hasMany(GameRating::class);
    }

    public function trackings(): HasMany
    {
        return $this->hasMany(GameTracking::class);
    }

    /**
     * Garde les jeux qui ont au moins un des genres demandes.
     *
     * @param  list<string>  $genres
     */
    #[Scope]
    protected function withAnyGenre(Builder $query, array $genres): void
    {
        if ($genres === []) {
            return;
        }

        $query->where(function (Builder $query) use ($genres) {
            foreach ($genres as $genre) {
                $query->orWhereJsonContains('genres', $genre);
            }
        });
    }

    protected function casts(): array
    {
        return [
            'release_year' => 'integer',
            'genres' => 'array',
            'rating' => 'float',
        ];
    }
}
