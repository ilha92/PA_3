<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_guest_can_read_a_public_profile_with_favorites_and_activity(): void
    {
        User::factory()->create(['name' => 'Camille']);
        $user = User::factory()->create([
            'name' => 'Camille',
            'bio' => 'Je joue aux RPG.',
            'avatar_path' => 'avatars/camille.png',
            'banner_path' => 'banners/camille.png',
        ]);
        $celeste = $this->createGame('celeste');
        $hades = $this->createGame('hades');
        $user->favoriteGames()->attach([$hades->id => ['position' => 1], $celeste->id => ['position' => 2]]);
        $celeste->ratings()->create(['user_id' => $user->id, 'score' => 5]);
        $hades->trackings()->create(['user_id' => $user->id, 'status' => 'termine', 'review' => 'Superbe.']);

        $this->getJson("/api/users/{$user->id}")
            ->assertOk()
            ->assertJsonPath('data.id', (string) $user->id)
            ->assertJsonPath('data.name', 'Camille')
            ->assertJsonPath('data.bio', 'Je joue aux RPG.')
            ->assertJsonPath('data.avatarUrl', "/api/users/{$user->id}/avatar?v={$user->updated_at->timestamp}")
            ->assertJsonPath('data.bannerUrl', "/api/users/{$user->id}/banner?v={$user->updated_at->timestamp}")
            ->assertJsonPath('data.stats', ['games' => 1, 'finished' => 1, 'ratings' => 1, 'reviews' => 1, 'followers' => 0, 'following' => 0])
            ->assertJsonPath('data.favorites.*.slug', ['hades', 'celeste'])
            ->assertJsonCount(2, 'data.activity')
            ->assertJsonMissingPath('data.email')
            ->assertJsonMissingPath('data.avatar_path');

        $this->getJson('/api/profile')->assertUnauthorized();
        $this->putJson("/api/users/{$user->id}", ['name' => 'Autre nom'])->assertMethodNotAllowed();
    }

    public function test_a_signed_in_user_can_read_another_public_profile_and_their_own_profile(): void
    {
        $viewer = User::factory()->create(['name' => 'Alex']);
        $other = User::factory()->create(['name' => 'Camille']);

        $this->actingAs($viewer)->getJson("/api/users/{$other->id}")
            ->assertOk()
            ->assertJsonPath('data.name', 'Camille')
            ->assertJsonPath('data.avatarUrl', null)
            ->assertJsonPath('data.favorites', [])
            ->assertJsonPath('data.activity', []);

        $this->getJson('/api/profile')->assertOk()->assertJsonPath('name', 'Alex');
    }

    public function test_a_guest_can_list_the_games_of_a_user_by_status(): void
    {
        $user = User::factory()->create();
        $this->createGame('celeste')->trackings()->create(['user_id' => $user->id, 'status' => 'termine']);
        $this->createGame('hades')->trackings()->create(['user_id' => $user->id, 'status' => 'envie']);
        $this->createGame('tunic')->trackings()->create(['user_id' => User::factory()->create()->id, 'status' => 'termine']);

        $this->getJson("/api/users/{$user->id}/library")->assertOk()->assertJsonCount(2, 'data');
        $this->getJson("/api/users/{$user->id}/library?status=termine")
            ->assertOk()
            ->assertJsonPath('data.*.game.slug', ['celeste']);
        $this->getJson("/api/users/{$user->id}/library?status=autre")->assertJsonValidationErrors('status');
    }

    public function test_unknown_or_invalid_user_ids_return_not_found(): void
    {
        foreach (['999', 'camille', '0', '9223372036854775808'] as $id) {
            $this->getJson("/api/users/{$id}")->assertNotFound();
        }
        $this->getJson('/api/users/999/library')->assertNotFound();
    }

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
