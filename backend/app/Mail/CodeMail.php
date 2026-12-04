<?php

namespace App\Mail;

use App\Services\EmailCodeService;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

// Le mail qui contient le code à 6 chiffres.
class CodeMail extends Mailable
{
    public function __construct(
        public string $code,
        public string $type,
    ) {}

    public function envelope(): Envelope
    {
        // Le sujet change selon la raison du code.
        $sujet = $this->type === EmailCodeService::TYPE_MOT_DE_PASSE
            ? 'Replay : ton code pour changer de mot de passe'
            : 'Replay : ton code de confirmation';

        return new Envelope(subject: $sujet);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.code');
    }
}
