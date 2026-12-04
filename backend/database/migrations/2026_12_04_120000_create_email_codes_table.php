<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('email_codes', function (Blueprint $table) {
            $table->id();
            $table->string('email');
            // « inscription » ou « mot_de_passe » : à quoi sert le code.
            $table->string('type');
            // Le code est stocké haché, comme un mot de passe.
            $table->string('code');
            // Nombre de mauvais essais déjà faits.
            $table->unsignedTinyInteger('attempts')->default(0);
            $table->timestamp('expires_at');
            $table->timestamps();
            // Un seul code à la fois par e-mail et par type.
            $table->unique(['email', 'type']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('email_codes');
    }
};
