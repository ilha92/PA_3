<?php

namespace App\Services;

use App\Mail\CodeMail;
use App\Models\EmailCode;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

// Crée, envoie et vérifie les codes reçus par e-mail.
class EmailCodeService
{
    const TYPE_INSCRIPTION = 'inscription';

    const TYPE_MOT_DE_PASSE = 'mot_de_passe';

    // Durée de vie d'un code, en minutes.
    const VALIDITE = 10;

    // Nombre maximum de mauvais essais avant d'annuler le code.
    const ESSAIS_MAX = 5;

    // Temps minimum entre deux envois, en secondes.
    const ATTENTE = 60;

    // Crée un nouveau code (l'ancien est remplacé) et l'envoie par e-mail.
    public function send(string $email, string $type): void
    {
        // Six chiffres, avec des zéros devant si besoin.
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        EmailCode::updateOrCreate(
            ['email' => $email, 'type' => $type],
            [
                'code' => Hash::make($code),
                'attempts' => 0,
                'expires_at' => now()->addMinutes(self::VALIDITE),
            ],
        );

        Mail::to($email)->send(new CodeMail($code, $type));
    }

    // Dit si on peut envoyer un nouveau code (pas de mail envoyé il y a moins d'une minute).
    public function canSend(string $email, string $type): bool
    {
        $emailCode = EmailCode::where('email', $email)->where('type', $type)->first();

        if (! $emailCode) {
            return true;
        }

        return $emailCode->updated_at->diffInSeconds(now()) >= self::ATTENTE;
    }

    // Vérifie le code saisi. Un bon code est supprimé : il ne sert qu'une fois.
    public function check(string $email, string $type, string $code): bool
    {
        $emailCode = EmailCode::where('email', $email)->where('type', $type)->first();

        if (! $emailCode) {
            return false;
        }

        // Code expiré ou trop d'essais ratés : on le supprime.
        if ($emailCode->expires_at->isPast() || $emailCode->attempts >= self::ESSAIS_MAX) {
            $emailCode->delete();

            return false;
        }

        if (! Hash::check($code, $emailCode->code)) {
            $emailCode->increment('attempts');

            return false;
        }

        $emailCode->delete();

        return true;
    }
}
