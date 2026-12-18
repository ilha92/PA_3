<?php

use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\FollowController;
use App\Http\Controllers\GameController;
use App\Http\Controllers\GameRatingController;
use App\Http\Controllers\GameSearchController;
use App\Http\Controllers\GameTrackingController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PublicProfileController;
use App\Http\Controllers\ReviewLikeController;
use App\Http\Controllers\UserSearchController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));
Route::get('/games/search', GameSearchController::class);
Route::get('/games', [GameController::class, 'index']);
// Avant /games/{slug} : sinon « all » serait pris pour le nom d'un jeu.
Route::get('/games/all', [GameController::class, 'all']);
Route::get('/genres', [GameController::class, 'genres']);
Route::get('/games/{slug}', [GameController::class, 'show']);
Route::get('/games/{slug}/reviews', [GameTrackingController::class, 'reviews']);
Route::get('/users/search', UserSearchController::class);
Route::get('/users/{id}', PublicProfileController::class)->whereNumber('id');
Route::get('/users/{user}/library', [GameTrackingController::class, 'userLibrary'])->whereNumber('user');
Route::get('/users/{user}/{type}', [ProfileController::class, 'image'])->whereIn('type', ['banner', 'avatar']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/games/{slug}/rating', [GameRatingController::class, 'show']);
    Route::put('/games/{slug}/rating', [GameRatingController::class, 'update']);
    Route::delete('/games/{slug}/rating', [GameRatingController::class, 'destroy']);

    Route::get('/games/{slug}/tracking', [GameTrackingController::class, 'show']);
    Route::put('/games/{slug}/tracking', [GameTrackingController::class, 'update']);
    Route::delete('/games/{slug}/tracking', [GameTrackingController::class, 'destroy']);
    Route::get('/library', [GameTrackingController::class, 'library']);

    Route::get('/profile', [ProfileController::class, 'show']);
    Route::put('/profile', [ProfileController::class, 'update']);
    Route::delete('/profile', [ProfileController::class, 'destroy']);
    Route::put('/profile/favorites', [ProfileController::class, 'updateFavorites']);
    Route::put('/profile/ambiance', [ProfileController::class, 'updateAmbiance']);
    Route::post('/profile/{type}', [ProfileController::class, 'updateImage'])->whereIn('type', ['banner', 'avatar']);
    Route::delete('/profile/{type}', [ProfileController::class, 'destroyImage'])->whereIn('type', ['banner', 'avatar']);

    Route::post('/users/{user}/follow', [FollowController::class, 'store'])->whereNumber('user');
    Route::delete('/users/{user}/follow', [FollowController::class, 'destroy'])->whereNumber('user');

    Route::post('/reviews/{tracking}/like', [ReviewLikeController::class, 'store']);
    Route::delete('/reviews/{tracking}/like', [ReviewLikeController::class, 'destroy']);

    Route::get('/user', function (Request $request) {
        $user = $request->user();

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'ambiance' => $user->ambiance ?? 'none',
            'is_admin' => $user->isAdmin(),
        ];
    });
});

Route::middleware(['auth:sanctum', 'admin'])->prefix('admin')->group(function () {
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::post('/users', [AdminUserController::class, 'store']);
    Route::get('/users/{user}', [AdminUserController::class, 'show'])->whereNumber('user');
    Route::put('/users/{user}', [AdminUserController::class, 'update'])->whereNumber('user');
    Route::delete('/users/{user}', [AdminUserController::class, 'destroy'])->whereNumber('user');
});
