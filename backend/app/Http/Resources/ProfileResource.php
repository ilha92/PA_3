<?php

namespace App\Http\Resources;

use App\Models\Game;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class ProfileResource extends JsonResource
{
    // Tout ce qu'affiche une page profil, la sienne (/profile) comme celle d'un autre joueur (/users/{id}).
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->id,
            'name' => $this->name,
            'bio' => $this->bio,
            'avatarUrl' => $this->resource->profileImageUrl('avatar'),
            'bannerUrl' => $this->resource->profileImageUrl('banner'),
            'memberSince' => $this->created_at->toDateString(),
            'stats' => [
                'games' => $this->gameTrackings()->count(),
                'finished' => $this->gameTrackings()->where('status', 'termine')->count(),
                'ratings' => $this->gameRatings()->count(),
                'reviews' => $this->gameTrackings()->whereNotNull('review')->where('review', '!=', '')->count(),
                'followers' => $this->followers()->count(),
                'following' => $this->following()->count(),
            ],
            // Vrai si le joueur connecté qui regarde la page suit ce profil (faux pour un visiteur).
            'isFollowing' => (bool) $request->user('sanctum')?->following()->whereKey($this->id)->exists(),
            'ambiance' => $this->when(
                $request->user('sanctum')?->is($this->resource),
                $this->ambiance ?? 'none',
            ),
            'favorites' => GameResource::collection($this->favoriteGames()->get()),
            'activity' => $this->activity(),
        ];
    }

    // Les 4 derniers jeux notés ou commentés, avec la note et l'avis de chacun.
    private function activity(): array
    {
        $ratings = $this->gameRatings()->latest('updated_at')->limit(4)->get(['game_id', 'updated_at']);
        $reviews = $this->gameTrackings()
            ->whereNotNull('review')
            ->where('review', '!=', '')
            ->latest('updated_at')
            ->limit(4)
            ->get(['game_id', 'updated_at']);

        $latest = $ratings->toBase()->concat($reviews)->sortByDesc('updated_at')->unique('game_id')->take(4);
        $gameIds = $latest->pluck('game_id');

        $games = Game::query()->whereIn('id', $gameIds)->get()->keyBy('id');
        $scores = $this->gameRatings()->whereIn('game_id', $gameIds)->pluck('score', 'game_id');
        $trackings = $this->gameTrackings()->whereIn('game_id', $gameIds)->get()->keyBy('game_id');

        return $latest->map(fn ($entry) => [
            'game' => new GameResource($games[$entry->game_id]),
            'score' => $scores->get($entry->game_id),
            'status' => $trackings->get($entry->game_id)?->status,
            'review' => $trackings->get($entry->game_id)?->review ?: null,
            'date' => $entry->updated_at->toDateString(),
        ])->values()->all();
    }
}
