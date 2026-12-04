<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

// Un code reçu par e-mail (inscription ou mot de passe oublié).
#[Fillable(['email', 'type', 'code', 'attempts', 'expires_at'])]
class EmailCode extends Model
{
    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
        ];
    }
}
