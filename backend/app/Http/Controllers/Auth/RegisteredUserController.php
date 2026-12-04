<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\EmailCodeService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Illuminate\Validation\ValidationException;

class RegisteredUserController extends Controller
{
    // Crée le compte (non vérifié) et envoie le code par e-mail. L'utilisateur n'est pas connecté.
    public function store(Request $request, EmailCodeService $codes): Response
    {
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255'],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
        ]);

        $user = User::where('email', $request->email)->first();

        // Un e-mail déjà vérifié appartient à quelqu'un : on refuse.
        if ($user && $user->email_verified_at) {
            throw ValidationException::withMessages([
                'email' => 'Cet e-mail est déjà utilisé.',
            ]);
        }

        // Un compte jamais vérifié peut être recréé (par exemple si le code a expiré).
        if ($user && ! $codes->canSend($user->email, EmailCodeService::TYPE_INSCRIPTION)) {
            throw ValidationException::withMessages([
                'email' => 'Attends une minute avant de redemander un code.',
            ]);
        }

        User::updateOrCreate(
            ['email' => $request->email],
            [
                'name' => $request->name,
                'password' => Hash::make($request->string('password')),
            ],
        );

        $codes->send($request->email, EmailCodeService::TYPE_INSCRIPTION);

        return response()->noContent();
    }
}
