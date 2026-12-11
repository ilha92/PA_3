<?php

namespace App\Http\Controllers;

use App\Http\Resources\GameResource;
use App\Models\Game;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GameController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'genres' => ['array'],
            'genres.*' => ['string', 'max:100'],
        ]);

        $games = Game::query()
            ->withAvg('ratings', 'score')
            ->withCount('ratings')
            ->withAnyGenre($validated['genres'] ?? [])
            ->orderBy('id')
            ->paginate(20);

        return GameResource::collection($games);
    }

    // Tout le catalogue en une fois, en version légère : c'est le navigateur qui le trie avec les algorithmes du cours.
    public function all(): JsonResponse
    {
        // Pas de orderBy : les jeux arrivent en vrac, le tri se fait côté frontend.
        $games = Game::query()
            ->select(['id', 'slug', 'title', 'release_year', 'developer', 'genres', 'cover_url', 'rating'])
            ->withAvg('ratings', 'score')
            ->withCount('ratings')
            ->get();

        // Les champs des cartes et les genres nécessaires au filtre, sans résumé ni grand visuel.
        $data = $games->map(fn (Game $game) => [
            'id' => (string) $game->id,
            'slug' => $game->slug,
            'title' => $game->title,
            'releaseYear' => $game->release_year,
            'developer' => $game->developer,
            'genres' => $game->genres,
            'coverUrl' => $game->cover_url,
            'rating' => $game->rating,
            'communityRating' => $game->ratings_avg_score === null
                ? null
                : round((float) $game->ratings_avg_score, 1),
            'communityRatingCount' => (int) $game->ratings_count,
        ]);

        return response()->json(['data' => $data]);
    }

    public function genres(): JsonResponse
    {
        $genres = Game::query()->pluck('genres')->flatten()->unique()->sort()->values();

        return response()->json(['data' => $genres]);
    }

    public function show(string $slug): GameResource
    {
        $game = Game::query()
            ->withAvg('ratings', 'score')
            ->withCount('ratings')
            ->where('slug', $slug)
            ->firstOrFail();

        return new GameResource($game);
    }
}
