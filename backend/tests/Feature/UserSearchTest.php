<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class UserSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_can_search_by_partial_display_name_without_case_sensitivity(): void
    {
        $user = User::factory()->create([
            'name' => 'Camille Martin',
            'avatar_path' => 'avatars/camille.png',
            'bio' => 'Private fixture',
        ]);
        User::factory()->create(['name' => 'Alex Dupont', 'email' => 'martin@example.test']);

        $this->getJson('/api/users/search?q=%20mArTi%20')
            ->assertOk()
            ->assertJsonPath('data', [[
                'id' => (string) $user->id,
                'name' => 'Camille Martin',
                'avatarUrl' => "/api/users/{$user->id}/avatar?v={$user->updated_at->timestamp}",
            ]]);
    }

    public function test_it_treats_search_wildcards_as_literal_characters(): void
    {
        $user = User::factory()->create(['name' => 'Player%_!']);
        User::factory()->create(['name' => 'Player123!']);

        $this->getJson('/api/users/search?q=%25_%21')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', (string) $user->id)
            ->assertJsonPath('data.0.avatarUrl', null);
    }

    public function test_it_returns_an_empty_paginated_collection_when_no_user_matches(): void
    {
        User::factory()->create(['name' => 'Camille']);

        $this->getJson('/api/users/search?q=Zelda')
            ->assertOk()
            ->assertJsonPath('data', [])
            ->assertJsonPath('meta.total', 0);
    }

    public function test_it_paginates_twenty_users_and_orders_homonyms_by_id(): void
    {
        $homonyms = User::factory()->count(21)->create(['name' => 'Camille Z']);
        $first = User::factory()->create(['name' => 'Camille A']);

        $pageOne = $this->getJson('/api/users/search?q=camille')
            ->assertOk()
            ->assertJsonCount(20, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 20)
            ->assertJsonPath('meta.total', 22)
            ->assertJsonPath('meta.last_page', 2);

        $this->assertSame(
            $homonyms->take(19)->prepend($first)->pluck('id')->map(strval(...))->all(),
            array_column($pageOne->json('data'), 'id'),
        );

        $nextPage = $pageOne->json('links.next');
        $this->assertStringContainsString('q=camille', $nextPage);

        $pageTwo = $this->getJson($nextPage)
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 2);

        $this->assertSame(
            $homonyms->slice(19)->pluck('id')->map(strval(...))->all(),
            array_column($pageTwo->json('data'), 'id'),
        );
    }

    #[DataProvider('invalidSearchParameters')]
    public function test_it_rejects_invalid_search_parameters(string $query, string $field): void
    {
        $this->getJson('/api/users/search'.$query)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($field);
    }

    public static function invalidSearchParameters(): array
    {
        return [
            'missing query' => ['', 'q'],
            'blank query' => ['?q=%20%20', 'q'],
            'array query' => ['?q[]=camille', 'q'],
            'long query' => ['?q='.str_repeat('a', 101), 'q'],
            'empty page' => ['?q=camille&page=', 'page'],
            'zero page' => ['?q=camille&page=0', 'page'],
            'negative page' => ['?q=camille&page=-1', 'page'],
            'fractional page' => ['?q=camille&page=1.5', 'page'],
            'non-numeric page' => ['?q=camille&page=abc', 'page'],
            'array page' => ['?q=camille&page[]=1', 'page'],
            'page above maximum' => ['?q=camille&page=2147483648', 'page'],
        ];
    }
}
