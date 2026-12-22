<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use InteractsWithTenantData;

    public function test_login_succeeds_with_valid_credentials(): void
    {
        $user = $this->createUser('admin', [
            'email'    => 'admin@test.local',
            'password' => Hash::make('Correct@123'),
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email'    => 'admin@test.local',
            'password' => 'Correct@123',
        ]);

        $response->assertStatus(200)
            ->assertJsonPath('data.email', 'admin@test.local')
            ->assertJsonPath('data.role', 'admin');
        $this->assertNotEmpty($response->json('data.permissions'));
    }

    public function test_login_fails_with_wrong_password(): void
    {
        $this->createUser('admin', [
            'email'    => 'admin@test.local',
            'password' => Hash::make('Correct@123'),
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email'    => 'admin@test.local',
            'password' => 'WrongPass@1',
        ]);

        $response->assertStatus(422);
        $this->assertStringContainsString('salah', (string) $response->getContent());
    }

    public function test_login_fails_for_inactive_user(): void
    {
        $this->createUser('admin', [
            'email'    => 'inactive@test.local',
            'password' => Hash::make('Correct@123'),
            'status'   => 'inactive',
        ]);

        $response = $this->postJson('/api/auth/login', [
            'email'    => 'inactive@test.local',
            'password' => 'Correct@123',
        ]);

        $response->assertStatus(422);
        $this->assertStringContainsString('tidak aktif', (string) $response->getContent());
    }

    public function test_login_requires_email_and_password(): void
    {
        $response = $this->postJson('/api/auth/login', []);
        $response->assertStatus(422)
            ->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_me_requires_authentication(): void
    {
        $response = $this->getJson('/api/auth/me');
        $response->assertStatus(401);
    }

    public function test_me_returns_session_user(): void
    {
        $user = $this->createUser('admin');
        $this->actingAsApi($user);

        $response = $this->getJson('/api/auth/me');
        $response->assertStatus(200)
            ->assertJsonPath('data.email', 'admin@test.local')
            ->assertJsonPath('data.role', 'admin');
    }

    public function test_csrf_cookie_endpoint_returns_no_content(): void
    {
        $response = $this->get('/api/sanctum/csrf-cookie');
        $response->assertStatus(204);
    }

    public function test_unauthenticated_api_request_returns_401(): void
    {
        $response = $this->getJson('/api/categories');
        $response->assertStatus(401);
    }

    public function test_inactive_user_session_rejected_with_401(): void
    {
        $user = $this->createUser('admin', [
            'email'  => 'willbeinactive@test.local',
            'status' => 'active',
        ]);
        $this->actingAsApi($user);

        // Deactivate the user
        $user->update(['status' => 'inactive']);

        // Session must be rejected now
        $this->getJson('/api/auth/me')->assertStatus(401);
    }
}
