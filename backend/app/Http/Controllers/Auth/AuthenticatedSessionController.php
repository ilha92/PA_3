<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\EmailCodeService;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthenticatedSessionController extends Controller
{
    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request, EmailCodeService $codes): Response
    {
        $request->authenticate();

        // Le mot de passe est bon mais l'e-mail n'est pas confirmé : on déconnecte et on renvoie un code.
        $user = Auth::user();
        if ($user->email_verified_at === null) {
            Auth::guard('web')->logout();

            if ($codes->canSend($user->email, EmailCodeService::TYPE_INSCRIPTION)) {
                $codes->send($user->email, EmailCodeService::TYPE_INSCRIPTION);
            }

            throw ValidationException::withMessages([
                'email' => 'email_not_verified',
            ]);
        }

        $request->session()->regenerate();

        return response()->noContent();
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): Response
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();

        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
