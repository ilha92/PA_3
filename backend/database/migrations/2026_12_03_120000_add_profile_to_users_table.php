<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('bio', 300)->nullable();
            // Chemins des images dans storage/app/private, jamais exposés tels quels.
            $table->string('banner_path')->nullable();
            $table->string('avatar_path')->nullable();
        });

        // Les 4 jeux favoris affichés sur le profil, dans l'ordre choisi.
        Schema::create('favorite_games', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('game_id')->constrained()->cascadeOnDelete();
            $table->unsignedTinyInteger('position');
            $table->primary(['user_id', 'game_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('favorite_games');

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['bio', 'banner_path', 'avatar_path']);
        });
    }
};
