<?php

namespace App\Http\Controllers;

use App\Http\Resources\GameResource;
use App\Models\Game;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfileController extends Controller
{
    // Renvoie tout ce qu'affiche la page profil de l'utilisateur connecté.
    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'name' => $user->name,
            'bio' => $user->bio,
            'bannerUrl' => $this->imageUrl($user, 'banner'),
            'avatarUrl' => $this->imageUrl($user, 'avatar'),
            'memberSince' => $user->created_at->toDateString(),
            'stats' => [
                'games' => $user->gameTrackings()->count(),
                'finished' => $user->gameTrackings()->where('status', 'termine')->count(),
                'ratings' => $user->gameRatings()->count(),
                'reviews' => $user->gameTrackings()->whereNotNull('review')->where('review', '!=', '')->count(),
            ],
            'favorites' => GameResource::collection($user->favoriteGames()->get()),
            'activity' => $this->activity($user),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'bio' => ['nullable', 'string', 'max:300'],
        ]);

        $request->user()->update(['name' => $validated['name'], 'bio' => $validated['bio'] ?? null]);

        return $this->show($request);
    }

    // Remplace les favoris par la liste reçue, dans l'ordre.
    public function updateFavorites(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'favorites' => ['present', 'array', 'max:4'],
            'favorites.*' => ['integer', 'distinct', 'exists:games,id'],
        ]);

        $user = $request->user();
        $user->favoriteGames()->detach();
        foreach ($validated['favorites'] as $index => $gameId) {
            $user->favoriteGames()->attach((int) $gameId, ['position' => $index + 1]);
        }

        return $this->show($request);
    }

    // Supprime le compte et tout ce qui en dépend (notes, avis, favoris, images), puis ferme la session.
    public function destroy(Request $request): Response
    {
        $request->validate(['password' => ['required', 'current_password']]);

        $user = $request->user();
        Storage::delete(array_filter([$user->banner_path, $user->avatar_path]));

        Auth::guard('web')->logout();
        $user->delete();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->noContent();
    }

    // $type vaut « banner » ou « avatar » (2 Mo maximum : la limite de nginx en production).
    public function updateImage(Request $request, string $type): JsonResponse
    {
        $request->validate([
            'image' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2000'],
        ]);

        $this->replaceImage($request->user(), $type, $request->file('image')->store("{$type}s"));

        return $this->show($request);
    }

    public function destroyImage(Request $request, string $type): JsonResponse
    {
        $this->replaceImage($request->user(), $type, null);

        return $this->show($request);
    }

    // Route publique : sert la bannière ou la photo de profil d'un utilisateur.
    public function image(User $user, string $type): StreamedResponse
    {
        $path = $user->{"{$type}_path"};
        abort_unless($path && Storage::exists($path), 404);

        return Storage::response($path, null, [
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    }

    private function replaceImage(User $user, string $type, ?string $path): void
    {
        $column = "{$type}_path";
        if ($user->$column) {
            Storage::delete($user->$column);
        }
        $user->update([$column => $path]);
    }

    // L'horodatage change l'adresse à chaque modification, pour contourner le cache du navigateur.
    private function imageUrl(User $user, string $type): ?string
    {
        return $user->{"{$type}_path"} ? "/api/users/{$user->id}/{$type}?v={$user->updated_at->timestamp}" : null;
    }

    // Les 4 derniers jeux notés ou commentés, avec la note et l'avis de chacun.
    private function activity(User $user): array
    {
        $ratings = $user->gameRatings()->latest('updated_at')->limit(4)->get(['game_id', 'updated_at']);
        $reviews = $user->gameTrackings()
            ->whereNotNull('review')
            ->where('review', '!=', '')
            ->latest('updated_at')
            ->limit(4)
            ->get(['game_id', 'updated_at']);

        $latest = $ratings->toBase()->concat($reviews)->sortByDesc('updated_at')->unique('game_id')->take(4);
        $gameIds = $latest->pluck('game_id');

        $games = Game::query()->whereIn('id', $gameIds)->get()->keyBy('id');
        $scores = $user->gameRatings()->whereIn('game_id', $gameIds)->pluck('score', 'game_id');
        $trackings = $user->gameTrackings()->whereIn('game_id', $gameIds)->get()->keyBy('game_id');

        return $latest->map(fn ($entry) => [
            'game' => new GameResource($games[$entry->game_id]),
            'score' => $scores->get($entry->game_id),
            'status' => $trackings->get($entry->game_id)?->status,
            'review' => $trackings->get($entry->game_id)?->review ?: null,
            'date' => $entry->updated_at->toDateString(),
        ])->values()->all();
    }
}
