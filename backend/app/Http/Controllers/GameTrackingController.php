<?php

namespace App\Http\Controllers;

use App\Http\Resources\GameResource;
use App\Models\Game;
use App\Models\GameTracking;
use App\Models\ReviewLike;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

class GameTrackingController extends Controller
{
    // Renvoie le statut et l'avis de l'utilisateur pour un jeu.
    public function show(Request $request, string $slug): JsonResponse
    {
        $game = Game::query()->where('slug', $slug)->firstOrFail();
        $tracking = $game->trackings()->where('user_id', $request->user()->id)->first();

        return response()->json([
            'status' => $tracking?->status,
            'review' => $tracking?->review,
        ]);
    }

    // Crée le suivi du jeu, ou le modifie s'il existe déjà.
    public function update(Request $request, string $slug): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(GameTracking::STATUSES)],
            'review' => ['nullable', 'string', 'max:2000'],
        ]);

        $game = Game::query()->where('slug', $slug)->firstOrFail();
        $tracking = $game->trackings()->updateOrCreate(
            ['user_id' => $request->user()->id],
            ['status' => $validated['status'], 'review' => $validated['review'] ?? null],
        );

        return response()->json([
            'status' => $tracking->status,
            'review' => $tracking->review,
        ]);
    }

    // Retire le jeu de la bibliothèque de l'utilisateur.
    public function destroy(Request $request, string $slug): Response
    {
        $game = Game::query()->where('slug', $slug)->firstOrFail();
        $game->trackings()->where('user_id', $request->user()->id)->delete();

        return response()->noContent();
    }

    // Liste les avis écrits par tous les joueurs sur un jeu, du plus récent au plus ancien.
    public function reviews(Request $request, string $slug): JsonResponse
    {
        $game = Game::query()->where('slug', $slug)->firstOrFail();

        $trackings = $game->trackings()
            ->with('user')
            ->withCount('likes')
            ->whereNotNull('review')
            ->where('review', '!=', '')
            ->latest('updated_at')
            ->limit(50)
            ->get();

        // La route est publique : on récupère l'utilisateur seulement s'il est connecté.
        $currentUser = $request->user('sanctum');

        // Les avis que l'utilisateur connecté a déjà aimés.
        $likedIds = [];
        if ($currentUser) {
            $likedIds = ReviewLike::query()->where('user_id', $currentUser->id)->pluck('game_tracking_id')->all();
        }

        $reviews = [];
        foreach ($trackings as $tracking) {
            // On renvoie seulement le nom du joueur, jamais son e-mail.
            $reviews[] = [
                'id' => $tracking->id,
                'author' => $tracking->user->name,
                'status' => $tracking->status,
                'review' => $tracking->review,
                'date' => $tracking->updated_at->toDateString(),
                'likes' => $tracking->likes_count,
                'likedByMe' => in_array($tracking->id, $likedIds),
            ];
        }

        return response()->json(['data' => $reviews]);
    }

    public function library(Request $request): JsonResponse
    {
        return $this->userLibrary($request, $request->user());
    }

    // Liste les jeux suivis par un utilisateur, avec un filtre optionnel sur le statut.
    public function userLibrary(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['nullable', Rule::in(GameTracking::STATUSES)],
        ]);

        $query = $user->gameTrackings()->with('game')->latest('updated_at');

        if (! empty($validated['status'])) {
            $query->where('status', $validated['status']);
        }

        $entries = [];
        foreach ($query->get() as $tracking) {
            $entries[] = [
                'status' => $tracking->status,
                'review' => $tracking->review,
                'game' => new GameResource($tracking->game),
            ];
        }

        return response()->json(['data' => $entries]);
    }
}
