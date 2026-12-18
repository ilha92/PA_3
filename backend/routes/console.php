<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('user:grant-admin {email}', function (string $email) {
    $user = User::query()->where('email', strtolower($email))->first();

    if (! $user) {
        $this->error("Aucun compte pour {$email}.");

        return 1;
    }

    $user->is_admin = true;
    $user->save();

    $this->info("Admin activé pour {$user->email} (id {$user->id}).");

    return 0;
})->purpose('Accorder les droits admin à un utilisateur');
