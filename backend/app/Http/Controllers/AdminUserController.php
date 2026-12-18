<?php

namespace App\Http\Controllers;

use App\Http\Resources\AdminUserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\ValidationException;

class AdminUserController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'page' => ['sometimes', 'integer', 'min:1', 'max:2147483647'],
        ]);

        $users = User::query()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(25, page: (int) ($validated['page'] ?? 1));

        return AdminUserResource::collection($users);
    }

    public function update(Request $request, User $user): AdminUserResource
    {
        $validated = $request->validate([
            'is_admin' => ['required', 'boolean'],
        ]);

        if ($request->user()->is($user) && ! $validated['is_admin']) {
            throw ValidationException::withMessages([
                'is_admin' => 'Tu ne peux pas retirer ton propre accès admin.',
            ]);
        }

        $user->is_admin = $validated['is_admin'];
        $user->save();

        return new AdminUserResource($user);
    }
}
