<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\GameRating;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GameCatalogTest extends TestCase
{
    use RefreshDatabase;

    // Crée un jeu avec juste ce qu'il faut pour les tests.
    private function creerJeu(string $slug, string $titre): Game
    {
        return Game::create([
            'slug' => $slug,
            'title' => $titre,
            'release_year' => 2020,
            'developer' => 'Studio',
            'genres' => ['Adventure'],
            'cover_url' => '/covers/placeholder.svg',
            'summary' => 'Un long résumé qui ne doit pas être envoyé.',
        ]);
    }

    public function test_tout_le_catalogue_est_renvoye_sans_pagination(): void
    {
        for ($numero = 1; $numero <= 25; $numero++) {
            $this->creerJeu("jeu-{$numero}", "Jeu {$numero}");
        }

        // Plus de 20 jeux d'un coup : pas de pages, contrairement à /api/games.
        $this->getJson('/api/games/all')
            ->assertOk()
            ->assertJsonCount(25, 'data');
    }

    public function test_seuls_les_champs_d_une_carte_de_jeu_et_les_genres_sont_envoyes(): void
    {
        $this->creerJeu('hades', 'Hades');

        $jeu = $this->getJson('/api/games/all')->assertOk()->json('data.0');

        $this->assertSame([
            'id', 'slug', 'title', 'releaseYear', 'developer', 'genres', 'coverUrl',
            'rating', 'communityRating', 'communityRatingCount',
        ], array_keys($jeu));
        $this->assertSame(['Adventure'], $jeu['genres']);
    }

    public function test_la_note_des_joueurs_est_la_moyenne_arrondie(): void
    {
        $jeu = $this->creerJeu('hades', 'Hades');
        $this->creerJeu('celeste', 'Celeste');

        foreach ([5, 4, 4] as $note) {
            GameRating::create([
                'user_id' => User::factory()->create()->id,
                'game_id' => $jeu->id,
                'score' => $note,
            ]);
        }

        $jeux = collect($this->getJson('/api/games/all')->json('data'))->keyBy('slug');

        $this->assertSame(4.3, $jeux['hades']['communityRating']);
        $this->assertSame(3, $jeux['hades']['communityRatingCount']);
        // Un jeu sans avis n'a pas de note des joueurs.
        $this->assertNull($jeux['celeste']['communityRating']);
        $this->assertSame(0, $jeux['celeste']['communityRatingCount']);
    }

    public function test_la_route_all_n_est_pas_prise_pour_un_jeu(): void
    {
        $this->getJson('/api/games/all')->assertOk()->assertJsonCount(0, 'data');
    }
}
