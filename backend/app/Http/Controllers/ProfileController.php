<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProfileResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ProfileController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json((new ProfileResource($request->user()))->resolve($request));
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

    public function updateAmbiance(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ambiance' => ['required', 'string', Rule::in(['none', 'frutigeraero', 'greennostalgia', 'ambiance'])],
        ]);

        $request->user()->update(['ambiance' => $validated['ambiance']]);

        return response()->json(['ambiance' => $validated['ambiance']]);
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
}
