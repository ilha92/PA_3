<?php

namespace App\Http\Controllers;

use App\Http\Resources\UserSearchResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class UserSearchController extends Controller
{
    public function __invoke(Request $request): AnonymousResourceCollection
    {
        $validated = $request->validate([
            'q' => ['required', 'string', 'min:1', 'max:100'],
            'page' => ['sometimes', 'required', 'integer', 'min:1', 'max:2147483647'],
        ]);

        $query = trim($validated['q']);
        $pattern = strtr($query, ['!' => '!!', '%' => '!%', '_' => '!_']);

        $users = User::query()
            ->select(['id', 'name', 'avatar_path', 'updated_at'])
            ->whereRaw("LOWER(name) LIKE LOWER(?) ESCAPE '!'", ["%{$pattern}%"])
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(20, page: (int) ($validated['page'] ?? 1))
            ->appends(['q' => $query]);

        return UserSearchResource::collection($users);
    }
}
