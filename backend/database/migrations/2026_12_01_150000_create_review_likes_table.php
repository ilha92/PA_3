<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('review_likes', function (Blueprint $table) {
            $table->id();
            // Le joueur qui aime l'avis.
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            // L'avis aimé (un avis est stocké dans la table game_trackings).
            $table->foreignId('game_tracking_id')->constrained()->cascadeOnDelete();
            $table->timestamps();
            // Un joueur ne peut aimer un avis qu'une seule fois.
            $table->unique(['user_id', 'game_tracking_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('review_likes');
    }
};
