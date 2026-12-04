<?php

namespace App\Http\Controllers;

use App\Http\Resources\GameResource;
use App\Models\Game;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class GameController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $query =Game::query()->orderBy('id');

        if ($request->has('page')) {
            $request->validate([
                'page' => ['required', 'integer', 'min:1'],
            ]);
            return GameResource::collection($query->paginate(12));
        }
        return GameResource::collection($query->get());
    }

    public function show(string $slug): GameResource
    {
        $game = Game::query()->where('slug', $slug)->firstOrFail();

        return new GameResource($game);
    }
}
