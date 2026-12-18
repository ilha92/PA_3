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

    public function test_admins_can_create_a_user(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->postJson('/api/admin/users', [
            'name' => 'Nouveau',
            'email' => 'nouveau@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'is_admin' => true,
        ])
            ->assertCreated()
            ->assertJsonPath('data.email', 'nouveau@example.com')
            ->assertJsonPath('data.is_admin', true);

        $this->assertDatabaseHas('users', [
            'email' => 'nouveau@example.com',
            'is_admin' => true,
        ]);
        $this->assertNotNull(User::where('email', 'nouveau@example.com')->value('email_verified_at'));
    }

    public function test_admins_can_update_a_user(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create(['name' => 'Ancien']);

        $this->actingAs($admin)->putJson("/api/admin/users/{$member->id}", [
            'name' => 'Nouveau nom',
            'email' => 'renomme@example.com',
            'is_admin' => true,
        ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Nouveau nom')
            ->assertJsonPath('data.email', 'renomme@example.com');

        $this->assertDatabaseHas('users', [
            'id' => $member->id,
            'name' => 'Nouveau nom',
            'email' => 'renomme@example.com',
            'is_admin' => true,
        ]);
    }

    public function test_admins_can_promote_another_user_with_admin_flag_only(): void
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

    public function test_admins_can_delete_another_user(): void
    {
        $admin = User::factory()->admin()->create();
        $member = User::factory()->create();

        $this->actingAs($admin)->deleteJson("/api/admin/users/{$member->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('users', ['id' => $member->id]);
    }

    public function test_admin_cannot_delete_themselves(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->deleteJson("/api/admin/users/{$admin->id}")
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['user']);

        $this->assertModelExists($admin);
    }

    public function test_user_endpoint_includes_is_admin_flag(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->getJson('/api/user')
            ->assertJsonPath('is_admin', true)
            ->assertJsonMissingPath('password');
    }
}
