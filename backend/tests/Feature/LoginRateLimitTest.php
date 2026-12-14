<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

class LoginRateLimitTest extends TestCase
{
    use InteractsWithTenantData;

    public function test_login_rate_limit_returns_429_after_limit(): void
    {
        $this->createUser('admin_gudang', [
            'email'    => 'target@test.local',
            'password' => Hash::make('Correct@123'),
        ]);

        // 10 failed attempts (limit: 10 per minute per IP+email)
        for ($i = 1; $i <= 10; $i++) {
            $response = $this->postJson('/api/auth/login', [
                'email'    => 'target@test.local',
                'password' => "WrongPass-{$i}",
            ]);
            $this->assertSame(422, $response->status(), "Attempt {$i} should be 422, not throttled yet.");
        }

        // 11th attempt hits the per-IP+email rate limit
        $response = $this->postJson('/api/auth/login', [
            'email'    => 'target@test.local',
            'password' => 'WrongPass-11',
        ]);

        $this->assertSame(429, $response->status(), '11th attempt within 1 minute must return 429.');
        // Laravel uses Retry-After header
        $this->assertNotNull($response->headers->get('Retry-After'));
    }

    public function test_rate_limit_response_has_retry_after_header(): void
    {
        $this->createUser('admin_gudang', [
            'email'    => 'target2@test.local',
            'password' => Hash::make('Correct@123'),
        ]);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/auth/login', [
                'email'    => 'target2@test.local',
                'password' => "Wrong-{$i}",
            ]);
        }

        $response = $this->postJson('/api/auth/login', [
            'email'    => 'target2@test.local',
            'password' => 'Wrong-final',
        ]);

        $this->assertSame(429, $response->status());
        $this->assertNotNull($response->headers->get('Retry-After'));
    }

    public function test_rate_limit_does_not_leak_account_existence(): void
    {
        // Non-existent email — login returns 422 (generic), same as wrong password
        $response = $this->postJson('/api/auth/login', [
            'email'    => 'ghost@test.local',
            'password' => 'SomePass@1',
        ]);
        $response->assertStatus(422);
    }

    public function test_different_email_not_blocked_by_other_email_limit(): void
    {
        $this->createUser('admin_gudang', [
            'email'    => 'first@test.local',
            'password' => Hash::make('Correct@123'),
        ]);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/auth/login', [
                'email'    => 'first@test.local',
                'password' => "Wrong-{$i}",
            ]);
        }

        // Different email — should NOT be throttled
        $response = $this->postJson('/api/auth/login', [
            'email'    => 'other@test.local',
            'password' => 'SomePass@1',
        ]);
        $this->assertSame(422, $response->status(), 'Different email should not inherit the rate limit.');
    }
}
