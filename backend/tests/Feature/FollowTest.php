<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FollowTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_follow(): void
    {
        $user = User::factory()->create();

        $this->postJson("/api/users/{$user->id}/follow")->assertUnauthorized();
        $this->deleteJson("/api/users/{$user->id}/follow")->assertUnauthorized();
        $this->getJson("/api/users/{$user->id}")->assertJsonPath('data.isFollowing', false);
    }

    public function test_a_user_can_follow_and_unfollow_another_user(): void
    {
        $viewer = User::factory()->create();
        $other = User::factory()->create();

        $this->actingAs($viewer)->postJson("/api/users/{$other->id}/follow")
            ->assertOk()
            ->assertJsonPath('data.id', (string) $other->id)
            ->assertJsonPath('data.isFollowing', true)
            ->assertJsonPath('data.stats.followers', 1);
        $this->actingAs($viewer)->postJson("/api/users/{$other->id}/follow")
            ->assertJsonPath('data.stats.followers', 1);

        $this->actingAs($viewer)->getJson("/api/users/{$other->id}")->assertJsonPath('data.isFollowing', true);
        $this->actingAs($viewer)->getJson('/api/profile')->assertJsonPath('stats.following', 1);

        $this->actingAs($viewer)->deleteJson("/api/users/{$other->id}/follow")
            ->assertOk()
            ->assertJsonPath('data.isFollowing', false)
            ->assertJsonPath('data.stats.followers', 0);
    }

    public function test_a_user_cannot_follow_themselves_or_an_unknown_user(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson("/api/users/{$user->id}/follow")->assertUnprocessable();
        $this->actingAs($user)->postJson('/api/users/999/follow')->assertNotFound();
        $this->assertDatabaseCount('follows', 0);
    }

    public function test_follows_are_removed_with_the_account(): void
    {
        $viewer = User::factory()->create();
        $other = User::factory()->create();
        $viewer->following()->attach($other);

        $other->delete();

        $this->assertDatabaseCount('follows', 0);
    }
}
