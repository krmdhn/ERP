<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Tests\Concerns\InteractsWithTenantData;
use Tests\TestCase;

/**
 * UserController: create admin, reset password, toggle status, change own password.
 * Enforces super_admin-only access and super_admin immutability.
 */
class UserManagementTest extends TestCase
{
    use InteractsWithTenantData;

    // ── Create admin ─────────────────────────────────────────────────────────

    public function test_super_admin_can_create_admin(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));

        $r = $this->postJson('/api/users', [
            'name'     => 'Budi Admin',
            'email'    => 'budi@test.local',
            'password' => 'Admin@12345',
        ]);

        $r->assertStatus(201)
            ->assertJsonPath('data.role', 'admin')
            ->assertJsonPath('data.email', 'budi@test.local');
    }

    public function test_admin_cannot_create_users(): void
    {
        $this->actingAsApi($this->createUser('admin'));

        $this->postJson('/api/users', [
            'name'     => 'Budi Admin',
            'email'    => 'budi@test.local',
            'password' => 'Admin@12345',
        ])->assertStatus(403);
    }

    public function test_new_user_role_is_always_admin(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));

        $r = $this->postJson('/api/users', [
            'name'     => 'Test User',
            'email'    => 'test@test.local',
            'password' => 'Admin@12345',
        ]);

        $r->assertStatus(201);
        $this->assertSame('admin', $r->json('data.role'));
    }

    public function test_create_user_validates_required_fields(): void
    {
        $this->actingAsApi($this->createUser('super_admin'));

        $this->postJson('/api/users', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'email', 'password']);
    }

    public function test_create_user_rejects_duplicate_email(): void
    {
        $this->createUser('admin', ['email' => 'dup@test.local']);
        $this->actingAsApi($this->createUser('super_admin'));

        $this->postJson('/api/users', [
            'name'     => 'Dup',
            'email'    => 'dup@test.local',
            'password' => 'Admin@12345',
        ])->assertStatus(422)->assertJsonValidationErrors(['email']);
    }

    // ── Reset password ───────────────────────────────────────────────────────

    public function test_super_admin_can_reset_admin_password(): void
    {
        $admin = $this->createUser('admin', ['email' => 'resetme@test.local']);
        $this->actingAsApi($this->createUser('super_admin'));

        $r = $this->patchJson("/api/users/{$admin->id}/password", [
            'password' => 'NewPass@12345',
        ]);

        $r->assertStatus(200)->assertJsonPath('data.id', $admin->id);
    }

    public function test_cannot_reset_super_admin_password(): void
    {
        $superAdmin = $this->createUser('super_admin');
        $this->actingAsApi($this->createUser('super_admin', ['email' => 'actor@test.local']));

        $this->patchJson("/api/users/{$superAdmin->id}/password", [
            'password' => 'NewPass@12345',
        ])->assertStatus(403);
    }

    // ── Update status ────────────────────────────────────────────────────────

    public function test_super_admin_can_deactivate_admin(): void
    {
        $admin = $this->createUser('admin', ['email' => 'deactivate@test.local']);
        $this->actingAsApi($this->createUser('super_admin'));

        $r = $this->patchJson("/api/users/{$admin->id}/status", ['status' => 'inactive']);
        $r->assertStatus(200)->assertJsonPath('data.status', 'inactive');
    }

    public function test_cannot_deactivate_super_admin(): void
    {
        $superAdmin = $this->createUser('super_admin');
        $this->actingAsApi($this->createUser('super_admin', ['email' => 'actor@test.local']));

        $this->patchJson("/api/users/{$superAdmin->id}/status", ['status' => 'inactive'])
            ->assertStatus(403);
    }

    // ── Inactive user rejected ───────────────────────────────────────────────

    public function test_inactive_user_gets_401_on_api_request(): void
    {
        $user = $this->createUser('admin', ['email' => 'willdie@test.local']);
        $this->actingAsApi($user);

        $user->update(['status' => 'inactive']);

        $this->getJson('/api/auth/me')->assertStatus(401);
    }

    // ── Change own password ──────────────────────────────────────────────────

    public function test_user_can_change_own_password(): void
    {
        $user = $this->createUser('admin', [
            'email'    => 'chpw@test.local',
            'password' => Hash::make('OldPass@123'),
        ]);
        $this->actingAsApi($user);

        $r = $this->postJson('/api/auth/change-password', [
            'current_password'      => 'OldPass@123',
            'password'              => 'NewPass@12345',
            'password_confirmation' => 'NewPass@12345',
        ]);

        $r->assertStatus(200);
        $this->assertTrue(Hash::check('NewPass@12345', $user->fresh()->password));
    }

    public function test_change_password_rejects_wrong_current_password(): void
    {
        $user = $this->createUser('admin', [
            'email'    => 'chpw@test.local',
            'password' => Hash::make('OldPass@123'),
        ]);
        $this->actingAsApi($user);

        $r = $this->postJson('/api/auth/change-password', [
            'current_password'      => 'WrongOld@123',
            'password'              => 'NewPass@12345',
            'password_confirmation' => 'NewPass@12345',
        ]);

        $r->assertStatus(422);
        $this->assertArrayHasKey('current_password', $r->json('errors'));
    }

    public function test_change_password_requires_confirmation_match(): void
    {
        $user = $this->createUser('admin', [
            'email'    => 'chpw@test.local',
            'password' => Hash::make('OldPass@123'),
        ]);
        $this->actingAsApi($user);

        $this->postJson('/api/auth/change-password', [
            'current_password'      => 'OldPass@123',
            'password'              => 'NewPass@12345',
            'password_confirmation' => 'Different@123',
        ])->assertStatus(422)->assertJsonValidationErrors(['password']);
    }

    public function test_change_password_requires_auth(): void
    {
        $this->postJson('/api/auth/change-password', [
            'current_password'      => 'OldPass@123',
            'password'              => 'NewPass@12345',
            'password_confirmation' => 'NewPass@12345',
        ])->assertStatus(401);
    }
}
