<?php

namespace Tests\Feature\Auth;

use App\Mail\CodeMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    // Récupère le code envoyé par e-mail (le mail est « faux » dans les tests).
    private function codeEnvoye(): string
    {
        $code = '';
        Mail::assertSent(CodeMail::class, function (CodeMail $mail) use (&$code) {
            $code = $mail->code;

            return true;
        });

        return $code;
    }

    public function test_un_code_est_envoye_par_e_mail(): void
    {
        Mail::fake();
        $user = User::factory()->create();

        $this->post('/forgot-password', ['email' => $user->email])->assertOk();

        Mail::assertSent(CodeMail::class, fn (CodeMail $mail) => $mail->hasTo($user->email) && $mail->type === 'mot_de_passe');
    }

    public function test_la_reponse_est_la_meme_si_le_compte_n_existe_pas(): void
    {
        Mail::fake();

        $this->post('/forgot-password', ['email' => 'inconnu@example.com'])->assertOk();

        Mail::assertNothingSent();
    }

    public function test_le_mot_de_passe_change_avec_le_bon_code(): void
    {
        Mail::fake();
        $user = User::factory()->create();
        $this->post('/forgot-password', ['email' => $user->email]);

        $response = $this->post('/reset-password', [
            'email' => $user->email,
            'code' => $this->codeEnvoye(),
            'password' => 'nouveau-mot-de-passe',
            'password_confirmation' => 'nouveau-mot-de-passe',
        ]);

        $response->assertOk();
        $this->assertTrue(Hash::check('nouveau-mot-de-passe', $user->fresh()->password));
    }

    public function test_un_mauvais_code_ne_change_pas_le_mot_de_passe(): void
    {
        Mail::fake();
        $user = User::factory()->create();
        $this->post('/forgot-password', ['email' => $user->email]);
        $bonCode = $this->codeEnvoye();

        $response = $this->post('/reset-password', [
            'email' => $user->email,
            'code' => $bonCode === '000000' ? '111111' : '000000',
            'password' => 'nouveau-mot-de-passe',
            'password_confirmation' => 'nouveau-mot-de-passe',
        ]);

        $response->assertSessionHasErrors('code');
        $this->assertTrue(Hash::check('password', $user->fresh()->password));
    }

    public function test_un_code_d_inscription_ne_sert_pas_a_changer_le_mot_de_passe(): void
    {
        Mail::fake();
        $user = User::factory()->unverified()->create();
        // Ce code est envoyé par la connexion d'un compte non vérifié (type « inscription »).
        $this->post('/login', ['email' => $user->email, 'password' => 'password']);
        $code = $this->codeEnvoye();

        $this->post('/reset-password', [
            'email' => $user->email,
            'code' => $code,
            'password' => 'nouveau-mot-de-passe',
            'password_confirmation' => 'nouveau-mot-de-passe',
        ])->assertSessionHasErrors('code');
    }

    public function test_changer_le_mot_de_passe_confirme_aussi_l_e_mail(): void
    {
        Mail::fake();
        $user = User::factory()->unverified()->create();
        $this->post('/forgot-password', ['email' => $user->email]);

        $this->post('/reset-password', [
            'email' => $user->email,
            'code' => $this->codeEnvoye(),
            'password' => 'nouveau-mot-de-passe',
            'password_confirmation' => 'nouveau-mot-de-passe',
        ])->assertOk();

        $this->assertNotNull($user->fresh()->email_verified_at);
    }

    public function test_un_code_expire_est_refuse(): void
    {
        Mail::fake();
        $user = User::factory()->create();
        $this->post('/forgot-password', ['email' => $user->email]);
        $code = $this->codeEnvoye();

        $this->travel(11)->minutes();

        $this->post('/reset-password', [
            'email' => $user->email,
            'code' => $code,
            'password' => 'nouveau-mot-de-passe',
            'password_confirmation' => 'nouveau-mot-de-passe',
        ])->assertSessionHasErrors('code');
    }
}
