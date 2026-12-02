<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable(['user_id', 'game_id', 'status', 'review'])]
class GameTracking extends Model
{
    // Les statuts possibles : envie d'y jouer, en cours, terminé, abandonné.
    public const STATUSES = ['envie', 'en_cours', 'termine', 'abandonne'];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function game(): BelongsTo
    {
        return $this->belongsTo(Game::class);
    }

    // Les « J'aime » reçus par l'avis de ce suivi.
    public function likes(): HasMany
    {
        return $this->hasMany(ReviewLike::class);
    }
}
