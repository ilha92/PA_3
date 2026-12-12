<?php

namespace App\Http\Controllers;

use App\Http\Resources\ProfileResource;
use App\Models\User;

class PublicProfileController extends Controller
{
    public function __invoke(string $id): ProfileResource
    {
        $id = ltrim($id, '0');
        $userId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
        abort_if($userId === false, 404);

        return new ProfileResource(User::query()->findOrFail($userId));
    }
}
