<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\EmailCodeService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class RegistrationCodeController extends Controller
{
    // Vérifie le code reçu par e-mail : si c'est bon, le compte est confirmé et connecté.
    public function verify(Request $request, EmailCodeService $codes): Response
    {
        $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'digits:6'],
        ]);

        $user = User::where('email', $request->email)->first();

        if (! $user || ! $codes->check($request->email, EmailCodeService::TYPE_INSCRIPTION, $request->code)) {
            throw ValidationException::withMessages([
                'code' => 'Code incorrect ou expiré.',
            ]);
        }

        $user->forceFill(['email_verified_at' => now()])->save();

        Auth::login($user);
        $request->session()->regenerate();

        return response()->noContent();
    }

    // Renvoie un nouveau code (au plus un par minute).
    public function resend(Request $request, EmailCodeService $codes): Response
    {
        $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', $request->email)->first();

        // Même réponse si le compte n'existe pas ou est déjà vérifié : on ne révèle rien.
        if (! $user || $user->email_verified_at) {
            return response()->noContent();
        }

        if (! $codes->canSend($user->email, EmailCodeService::TYPE_INSCRIPTION)) {
            throw ValidationException::withMessages([
                'email' => 'Attends une minute avant de redemander un code.',
            ]);
        }

        $codes->send($user->email, EmailCodeService::TYPE_INSCRIPTION);

        return response()->noContent();
    }
}
