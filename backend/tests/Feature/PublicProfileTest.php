<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicProfileTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_guest_can_read_only_the_requested_users_public_fields(): void
    {
        User::factory()->create(['name' => 'Camille']);
        $user = User::factory()->create([
            'name' => 'Camille',
            'bio' => 'Je joue aux RPG.',
            'avatar_path' => 'avatars/camille.png',
            'banner_path' => 'banners/camille.png',
        ]);

        $this->getJson("/api/users/{$user->id}")
            ->assertOk()
            ->assertExactJson(['data' => [
                'id' => (string) $user->id,
                'name' => 'Camille',
                'bio' => 'Je joue aux RPG.',
                'avatarUrl' => "/api/users/{$user->id}/avatar?v={$user->updated_at->timestamp}",
                'bannerUrl' => "/api/users/{$user->id}/banner?v={$user->updated_at->timestamp}",
            ]]);

        $this->getJson('/api/profile')->assertUnauthorized();
        $this->putJson("/api/users/{$user->id}", ['name' => 'Autre nom'])->assertMethodNotAllowed();
    }

    public function test_a_signed_in_user_can_read_another_public_profile_and_their_own_profile(): void
    {
        $viewer = User::factory()->create(['name' => 'Alex']);
        $other = User::factory()->create(['name' => 'Camille']);

        $this->actingAs($viewer)->getJson("/api/users/{$other->id}")
            ->assertOk()
            ->assertExactJson(['data' => [
                'id' => (string) $other->id,
                'name' => 'Camille',
                'avatarUrl' => null,
                'bannerUrl' => null,
                'bio' => null,
            ]]);

        $this->getJson('/api/profile')->assertOk()->assertJsonPath('name', 'Alex');
    }

    public function test_unknown_or_invalid_user_ids_return_not_found(): void
    {
        foreach (['999', 'camille', '0', '9223372036854775808'] as $id) {
            $this->getJson("/api/users/{$id}")->assertNotFound();
        }
    }
}
