<?php

namespace Tests\Feature;

use App\Models\Game;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_un_invite_ne_peut_pas_voir_ni_modifier_de_profil(): void
    {
        $this->getJson('/api/profile')->assertUnauthorized();
        $this->putJson('/api/profile', ['name' => 'Kenzo'])->assertUnauthorized();
        $this->putJson('/api/profile/favorites', ['favorites' => []])->assertUnauthorized();
        $this->putJson('/api/profile/ambiance', ['ambiance' => 'none'])->assertUnauthorized();
        $this->deleteJson('/api/profile', ['password' => 'password'])->assertUnauthorized();
        $this->postJson('/api/profile/banner')->assertUnauthorized();
    }

    public function test_un_utilisateur_modifie_son_nom_et_sa_description(): void
    {
        $user = User::factory()->create(['name' => 'Ancien nom']);

        $this->actingAs($user)
            ->putJson('/api/profile', ['name' => 'Kenzo', 'bio' => 'Fan de roguelikes'])
            ->assertOk()
            ->assertJsonPath('name', 'Kenzo')
            ->assertJsonPath('bio', 'Fan de roguelikes');

        $this->actingAs($user)
            ->putJson('/api/profile', ['name' => '', 'bio' => str_repeat('a', 301)])
            ->assertJsonValidationErrors(['name', 'bio']);
    }

    public function test_un_utilisateur_enregistre_son_theme_ambiance(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->putJson('/api/profile/ambiance', ['ambiance' => 'ambiance'])
            ->assertOk()
            ->assertJsonPath('ambiance', 'ambiance');

        $this->actingAs($user)
            ->getJson('/api/user')
            ->assertJsonPath('ambiance', 'ambiance');

        $this->actingAs($user)
            ->putJson('/api/profile/ambiance', ['ambiance' => 'inconnu'])
            ->assertJsonValidationErrors('ambiance');
    }

    public function test_un_utilisateur_range_ses_favoris_dans_l_ordre(): void
    {
        $user = User::factory()->create();
        $hades = $this->createGame('hades');
        $celeste = $this->createGame('celeste');

        $this->actingAs($user)
            ->putJson('/api/profile/favorites', ['favorites' => [$celeste->id, $hades->id]])
            ->assertOk()
            ->assertJsonPath('favorites.0.slug', 'celeste')
            ->assertJsonPath('favorites.1.slug', 'hades');

        $this->actingAs($user)
            ->putJson('/api/profile/favorites', ['favorites' => [$hades->id]])
            ->assertOk()
            ->assertJsonCount(1, 'favorites');
    }

    public function test_les_favoris_sont_limites_a_quatre_jeux_existants_sans_doublon(): void
    {
        $user = User::factory()->create();
        $games = collect(['a', 'b', 'c', 'd', 'e'])->map(fn ($slug) => $this->createGame($slug)->id);

        $this->actingAs($user)
            ->putJson('/api/profile/favorites', ['favorites' => $games->all()])
            ->assertJsonValidationErrors('favorites');

        $this->actingAs($user)
            ->putJson('/api/profile/favorites', ['favorites' => [$games[0], $games[0]]])
            ->assertJsonValidationErrors('favorites.0');

        $this->actingAs($user)
            ->putJson('/api/profile/favorites', ['favorites' => [999]])
            ->assertJsonValidationErrors('favorites.0');
    }

    public function test_un_utilisateur_supprime_son_compte_avec_son_mot_de_passe(): void
    {
        Storage::fake();
        $user = User::factory()->create();
        $game = $this->createGame('hades');
        $game->ratings()->create(['user_id' => $user->id, 'score' => 5]);
        $this->actingAs($user)->post('/api/profile/avatar', ['image' => $this->png()], ['Accept' => 'application/json']);

        $this->actingAs($user)
            ->deleteJson('/api/profile', ['password' => 'mauvais'])
            ->assertJsonValidationErrors('password');
        $this->assertModelExists($user);

        $this->actingAs($user)->deleteJson('/api/profile', ['password' => 'password'])->assertNoContent();

        $this->assertModelMissing($user);
        $this->assertDatabaseCount('game_ratings', 0);
        $this->assertSame([], Storage::allFiles('avatars'));
        $this->assertGuest('web');
    }

    public function test_l_activite_montre_les_quatre_derniers_jeux_notes_ou_commentes(): void
    {
        $user = User::factory()->create();
        $games = collect(['a', 'b', 'c', 'd', 'e'])->map(fn ($slug) => $this->createGame($slug));

        foreach ($games as $index => $game) {
            $this->travel(1)->minutes();
            $index % 2 === 0
                ? $game->ratings()->create(['user_id' => $user->id, 'score' => 4])
                : $game->trackings()->create(['user_id' => $user->id, 'status' => 'termine', 'review' => "Avis {$game->slug}"]);
        }

        $this->actingAs($user)
            ->getJson('/api/profile')
            ->assertOk()
            ->assertJsonCount(4, 'activity')
            ->assertJsonPath('activity.0.game.slug', 'e')
            ->assertJsonPath('activity.0.score', 4)
            ->assertJsonPath('activity.1.review', 'Avis d')
            ->assertJsonPath('activity.3.game.slug', 'b')
            ->assertJsonPath('stats.games', 2)
            ->assertJsonPath('stats.ratings', 3)
            ->assertJsonPath('stats.reviews', 2);
    }

    public function test_un_utilisateur_importe_puis_retire_sa_banniere_et_sa_photo(): void
    {
        Storage::fake();
        $user = User::factory()->create();

        foreach (['banner', 'avatar'] as $type) {
            $url = $this->actingAs($user)
                ->post("/api/profile/{$type}", ['image' => $this->png()], ['Accept' => 'application/json'])
                ->assertOk()
                ->json("{$type}Url");

            $this->assertStringStartsWith("/api/users/{$user->id}/{$type}", $url);
            $this->get($url)->assertOk();

            $this->actingAs($user)->deleteJson("/api/profile/{$type}")->assertOk()->assertJsonPath("{$type}Url", null);
            $this->assertSame([], Storage::allFiles("{$type}s"));
            $this->get("/api/users/{$user->id}/{$type}")->assertNotFound();
        }
    }

    public function test_l_image_doit_etre_legere_et_le_type_connu(): void
    {
        Storage::fake();
        $user = User::factory()->create();

        $this->actingAs($user)
            ->post('/api/profile/avatar', ['image' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf')], ['Accept' => 'application/json'])
            ->assertJsonValidationErrors('image');

        $this->actingAs($user)
            ->post('/api/profile/banner', ['image' => $this->png()->size(3000)], ['Accept' => 'application/json'])
            ->assertJsonValidationErrors('image');

        $this->actingAs($user)
            ->post('/api/profile/password', ['image' => $this->png()], ['Accept' => 'application/json'])
            ->assertNotFound();
    }

    // Une vraie image PNG de 1 pixel : le conteneur n'a pas GD pour en générer une.
    private function png(): UploadedFile
    {
        return UploadedFile::fake()->createWithContent(
            'image.png',
            base64_decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='),
        );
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
