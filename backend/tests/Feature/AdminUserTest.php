<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_cannot_access_admin_users(): void
    {
        $this->getJson('/api/admin/users')->assertUnauthorized();
    }

    public function test_non_admins_cannot_access_admin_users(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->getJson('/api/admin/users')->assertForbidden();
    }

    public function test_admins_can_list_users(): void
    {
        $admin = User::factory()->admin()->create();
        User::factory()->count(2)->create();

        $this->actingAs($admin)->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonPath('meta.total', 3)
            ->assertJsonStructure([
                'data' => [['id', 'name', 'email', 'is_admin', 'email_verified', 'member_since']],
            ]);
    }

    public function test_admins_can_promote_another_user(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['is_admin' => false]);

        $this->actingAs($admin)->putJson("/api/admin/users/{$member->id}", ['is_admin' => true])
            ->assertOk()
            ->assertJsonPath('data.is_admin', true);

        $this->assertTrue($member->fresh()->isAdmin());
    }

    public function test_admin_cannot_remove_their_own_role(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->putJson("/api/admin/users/{$admin->id}", ['is_admin' => false])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['is_admin']);

        $this->assertTrue($admin->fresh()->isAdmin());
    }

    public function test_user_endpoint_includes_is_admin_flag(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->getJson('/api/user')->assertJsonPath('is_admin', true);
    }
}
