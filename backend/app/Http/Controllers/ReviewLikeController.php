<?php

namespace App\Http\Controllers;

use App\Models\GameTracking;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewLikeController extends Controller
{
    // Ajoute un « J'aime » de l'utilisateur sur un avis.
    public function store(Request $request, GameTracking $tracking): JsonResponse
    {
        // firstOrCreate évite de compter deux fois le même « J'aime ».
        $tracking->likes()->firstOrCreate(['user_id' => $request->user()->id]);

        return response()->json(['likes' => $tracking->likes()->count()]);
    }

    // Retire le « J'aime » de l'utilisateur sur un avis.
    public function destroy(Request $request, GameTracking $tracking): JsonResponse
    {
        $tracking->likes()->where('user_id', $request->user()->id)->delete();

        return response()->json(['likes' => $tracking->likes()->count()]);
    }
}
