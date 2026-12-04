<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\EmailCodeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PasswordResetCodeController extends Controller
{
    // Envoie un code par e-mail pour changer de mot de passe.
    public function store(Request $request, EmailCodeService $codes): JsonResponse
    {
        $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::where('email', $request->email)->first();

        // On n'envoie rien si le compte n'existe pas ou si un code vient d'être envoyé.
        if ($user && $codes->canSend($user->email, EmailCodeService::TYPE_MOT_DE_PASSE)) {
            $codes->send($user->email, EmailCodeService::TYPE_MOT_DE_PASSE);
        }

        // Toujours la même réponse : on ne dit pas si l'e-mail a un compte.
        return response()->json([
            'status' => 'Si ce compte existe, un code vient d’être envoyé par e-mail.',
        ]);
    }
}
