<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'bio', 'banner_path', 'avatar_path', 'ambiance'])]
#[Hidden(['password', 'remember_token', 'banner_path', 'avatar_path'])]
class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    public function profileImageUrl(string $type): ?string
    {
        return $this->{"{$type}_path"} ? "/api/users/{$this->id}/{$type}?v={$this->updated_at->timestamp}" : null;
    }

    public function gameRatings(): HasMany
    {
        return $this->hasMany(GameRating::class);
    }

    public function gameTrackings(): HasMany
    {
        return $this->hasMany(GameTracking::class);
    }

    public function favoriteGames(): BelongsToMany
    {
        return $this->belongsToMany(Game::class, 'favorite_games')->orderByPivot('position');
    }

    // Les joueurs que cet utilisateur suit.
    public function following(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'follows', 'follower_id', 'followed_id')->withTimestamps();
    }

    // Les joueurs qui suivent cet utilisateur.
    public function followers(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'follows', 'followed_id', 'follower_id');
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_admin' => 'boolean',
        ];
    }

    public function isAdmin(): bool
    {
        return (bool) $this->is_admin;
    }
}
