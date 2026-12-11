<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProfileResource;
use App\Models\User;
use Illuminate\Http\Request;

class FollowController extends Controller
{
    // Suivre un joueur, puis renvoyer son profil à jour.
    public function store(Request $request, User $user): ProfileResource
    {
        abort_if($request->user()->is($user), 422, 'Impossible de se suivre soi-même.');

        $request->user()->following()->syncWithoutDetaching([$user->id]);

        return new ProfileResource($user);
    }

    public function destroy(Request $request, User $user): ProfileResource
    {
        $request->user()->following()->detach($user->id);

        return new ProfileResource($user);
    }
}
