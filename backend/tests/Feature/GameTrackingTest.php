<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GameTrackingTest extends TestCase
{
    use RefreshDatabase;

    public function test_un_invite_ne_peut_pas_utiliser_le_suivi(): void
    {
        $this->createGame('hades');

        $this->getJson('/api/games/hades/tracking')->assertUnauthorized();
        $this->putJson('/api/games/hades/tracking', ['status' => 'en_cours'])->assertUnauthorized();
        $this->deleteJson('/api/games/hades/tracking')->assertUnauthorized();
        $this->getJson('/api/library')->assertUnauthorized();
    }

    public function test_un_utilisateur_peut_suivre_un_jeu_puis_le_modifier_et_le_retirer(): void
    {
        $user = User::factory()->create();
        $this->createGame('hades');

        $this->actingAs($user)
            ->getJson('/api/games/hades/tracking')
            ->assertOk()
            ->assertJsonPath('status', null);

        $this->actingAs($user)
            ->putJson('/api/games/hades/tracking', ['status' => 'en_cours'])
            ->assertOk()
            ->assertJsonPath('status', 'en_cours');

        $this->actingAs($user)
            ->putJson('/api/games/hades/tracking', ['status' => 'termine', 'review' => 'Super jeu'])
            ->assertOk()
            ->assertJsonPath('status', 'termine')
            ->assertJsonPath('review', 'Super jeu');

        $this->assertDatabaseCount('game_trackings', 1);

        $this->actingAs($user)->deleteJson('/api/games/hades/tracking')->assertNoContent();

        $this->assertDatabaseCount('game_trackings', 0);
    }

    public function test_le_statut_doit_etre_valide(): void
    {
        $user = User::factory()->create();
        $this->createGame('hades');

        $this->actingAs($user)
            ->putJson('/api/games/hades/tracking', ['status' => 'nimporte'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    public function test_la_bibliotheque_montre_seulement_ses_jeux_et_filtre_par_statut(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $this->createGame('hades');
        $this->createGame('celeste');

        $this->actingAs($user)->putJson('/api/games/hades/tracking', ['status' => 'en_cours']);
        $this->actingAs($user)->putJson('/api/games/celeste/tracking', ['status' => 'envie']);
        $this->actingAs($otherUser)->putJson('/api/games/hades/tracking', ['status' => 'abandonne']);

        $this->actingAs($user)
            ->getJson('/api/library')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->actingAs($user)
            ->getJson('/api/library?status=envie')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.game.slug', 'celeste');
    }

    public function test_tout_le_monde_peut_lire_les_avis_des_joueurs(): void
    {
        $alice = User::factory()->create(['name' => 'Alice', 'email' => 'alice@example.com']);
        $bob = User::factory()->create(['name' => 'Bob']);
        $this->createGame('hades');

        $this->actingAs($alice)->putJson('/api/games/hades/tracking', ['status' => 'termine', 'review' => 'Génial']);
        $this->actingAs($bob)->putJson('/api/games/hades/tracking', ['status' => 'en_cours']);

        // On se déconnecte pour vérifier qu'un invité peut lire les avis.
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/games/hades/reviews')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.author', 'Alice')
            ->assertJsonPath('data.0.status', 'termine')
            ->assertJsonPath('data.0.review', 'Génial')
            ->assertDontSee('alice@example.com');
    }

    // Crée un jeu de test avec le slug donné.
    private function createGame(string $slug): Game
    {
        return Game::create([
            'slug' => $slug,
            'title' => ucfirst($slug),
            'release_year' => 2020,
            'developer' => 'Studio',
            'genres' => ['Action'],
            'cover_url' => '/covers/placeholder.svg',
        ]);
    }
}
