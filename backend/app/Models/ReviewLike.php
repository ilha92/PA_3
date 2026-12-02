<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['user_id', 'game_tracking_id'])]
class ReviewLike extends Model
{
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function tracking(): BelongsTo
    {
        return $this->belongsTo(GameTracking::class, 'game_tracking_id');
    }
}
