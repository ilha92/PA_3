<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\GameTracking;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewLikeTest extends TestCase
{
    use RefreshDatabase;

    public function test_un_invite_ne_peut_pas_aimer_un_avis(): void
    {
        $review = $this->createReview(User::factory()->create());

        $this->postJson("/api/reviews/{$review->id}/like")->assertUnauthorized();
        $this->deleteJson("/api/reviews/{$review->id}/like")->assertUnauthorized();
    }

    public function test_un_joueur_peut_aimer_un_avis_une_seule_fois_puis_retirer_son_like(): void
    {
        $review = $this->createReview(User::factory()->create());
        $fan = User::factory()->create();

        $this->actingAs($fan)->postJson("/api/reviews/{$review->id}/like")
            ->assertOk()
            ->assertJsonPath('likes', 1);

        // Aimer une deuxième fois ne change rien.
        $this->actingAs($fan)->postJson("/api/reviews/{$review->id}/like")
            ->assertOk()
            ->assertJsonPath('likes', 1);

        $this->actingAs($fan)->deleteJson("/api/reviews/{$review->id}/like")
            ->assertOk()
            ->assertJsonPath('likes', 0);

        $this->assertDatabaseCount('review_likes', 0);
    }

    public function test_l_auteur_peut_aimer_son_propre_avis(): void
    {
        $author = User::factory()->create();
        $review = $this->createReview($author);

        $this->actingAs($author)->postJson("/api/reviews/{$review->id}/like")
            ->assertOk()
            ->assertJsonPath('likes', 1);
    }

    public function test_tout_le_monde_voit_le_nombre_de_likes_d_un_avis(): void
    {
        $review = $this->createReview(User::factory()->create());
        $fan = User::factory()->create();

        $this->actingAs(User::factory()->create())->postJson("/api/reviews/{$review->id}/like");
        $this->actingAs($fan)->postJson("/api/reviews/{$review->id}/like");

        // Le fan voit les 2 likes et sait qu'il a aimé l'avis.
        $this->actingAs($fan)->getJson('/api/games/hades/reviews')
            ->assertOk()
            ->assertJsonPath('data.0.likes', 2)
            ->assertJsonPath('data.0.likedByMe', true);

        // Un invité voit aussi les 2 likes.
        $this->app['auth']->forgetGuards();

        $this->getJson('/api/games/hades/reviews')
            ->assertOk()
            ->assertJsonPath('data.0.likes', 2)
            ->assertJsonPath('data.0.likedByMe', false);
    }

    // Crée le jeu Hades et un avis écrit par le joueur donné.
    private function createReview(User $author): GameTracking
    {
        $game = Game::query()->firstOrCreate(['slug' => 'hades'], [
            'title' => 'Hades',
            'release_year' => 2020,
            'developer' => 'Supergiant Games',
            'genres' => ['Roguelike'],
            'cover_url' => '/covers/placeholder.svg',
        ]);

        return GameTracking::create([
            'user_id' => $author->id,
            'game_id' => $game->id,
            'status' => 'termine',
            'review' => 'Un super jeu.',
        ]);
    }
}
