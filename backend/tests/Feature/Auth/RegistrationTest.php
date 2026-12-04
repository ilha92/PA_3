<?php

namespace Tests\Feature\Auth;

use App\Mail\CodeMail;
use App\Models\EmailCode;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class RegistrationTest extends TestCase
{
    use RefreshDatabase;

    // Données d'inscription valides, réutilisées dans les tests.
    private function donnees(array $changements = []): array
    {
        return array_merge([
            'name' => 'Test User',
            'email' => 'test@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
        ], $changements);
    }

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

    public function test_l_inscription_envoie_un_code_et_ne_connecte_pas(): void
    {
        Mail::fake();

        $response = $this->post('/register', $this->donnees());

        $response->assertNoContent();
        $this->assertGuest();
        $this->assertNull(User::first()->email_verified_at);
        Mail::assertSent(CodeMail::class, fn (CodeMail $mail) => $mail->hasTo('test@example.com'));
    }

    public function test_le_code_n_est_pas_stocke_en_clair(): void
    {
        Mail::fake();

        $this->post('/register', $this->donnees());

        $this->assertNotEquals($this->codeEnvoye(), EmailCode::first()->code);
    }

    public function test_le_bon_code_confirme_le_compte_et_connecte(): void
    {
        Mail::fake();
        $this->post('/register', $this->donnees());

        $response = $this->post('/register/verify', [
            'email' => 'test@example.com',
            'code' => $this->codeEnvoye(),
        ]);

        $response->assertNoContent();
        $this->assertAuthenticated();
        $this->assertNotNull(User::first()->email_verified_at);
        $this->assertSame(0, EmailCode::count());
    }

    public function test_un_mauvais_code_est_refuse(): void
    {
        Mail::fake();
        $this->post('/register', $this->donnees());

        $response = $this->post('/register/verify', [
            'email' => 'test@example.com',
            'code' => $this->codeEnvoye() === '000000' ? '111111' : '000000',
        ]);

        $response->assertSessionHasErrors('code');
        $this->assertGuest();
        $this->assertNull(User::first()->email_verified_at);
    }

    public function test_un_code_expire_est_refuse(): void
    {
        Mail::fake();
        $this->post('/register', $this->donnees());
        $code = $this->codeEnvoye();

        $this->travel(11)->minutes();

        $this->post('/register/verify', ['email' => 'test@example.com', 'code' => $code])
            ->assertSessionHasErrors('code');
        $this->assertGuest();
    }

    public function test_apres_cinq_mauvais_essais_le_bon_code_ne_marche_plus(): void
    {
        Mail::fake();
        $this->post('/register', $this->donnees());
        $bonCode = $this->codeEnvoye();
        $mauvaisCode = $bonCode === '000000' ? '111111' : '000000';

        for ($i = 0; $i < 5; $i++) {
            $this->post('/register/verify', ['email' => 'test@example.com', 'code' => $mauvaisCode]);
        }

        $this->post('/register/verify', ['email' => 'test@example.com', 'code' => $bonCode])
            ->assertSessionHasErrors('code');
        $this->assertGuest();
    }

    public function test_un_code_ne_sert_qu_une_fois(): void
    {
        Mail::fake();
        $this->post('/register', $this->donnees());
        $code = $this->codeEnvoye();
        $this->post('/register/verify', ['email' => 'test@example.com', 'code' => $code]);
        $this->post('/logout');

        $this->post('/register/verify', ['email' => 'test@example.com', 'code' => $code])
            ->assertSessionHasErrors('code');
    }

    public function test_un_e_mail_deja_verifie_est_refuse(): void
    {
        Mail::fake();
        User::factory()->create(['email' => 'test@example.com']);

        $this->post('/register', $this->donnees())->assertSessionHasErrors('email');

        Mail::assertNothingSent();
    }

    public function test_un_compte_non_verifie_peut_se_reinscrire_apres_une_minute(): void
    {
        Mail::fake();
        $this->post('/register', $this->donnees());

        // Tout de suite : refusé, il faut attendre.
        $this->post('/register', $this->donnees(['name' => 'Autre Nom']))->assertSessionHasErrors('email');

        $this->travel(61)->seconds();
        $this->post('/register', $this->donnees(['name' => 'Autre Nom']))->assertNoContent();

        $this->assertSame(1, User::count());
        $this->assertSame('Autre Nom', User::first()->name);
        Mail::assertSent(CodeMail::class, 2);
    }

    public function test_on_peut_renvoyer_le_code_apres_une_minute(): void
    {
        Mail::fake();
        $this->post('/register', $this->donnees());

        $this->post('/register/resend', ['email' => 'test@example.com'])->assertSessionHasErrors('email');

        $this->travel(61)->seconds();
        $this->post('/register/resend', ['email' => 'test@example.com'])->assertNoContent();

        Mail::assertSent(CodeMail::class, 2);
    }

    public function test_renvoyer_un_code_ne_revele_pas_si_le_compte_existe(): void
    {
        Mail::fake();

        $this->post('/register/resend', ['email' => 'inconnu@example.com'])->assertNoContent();

        Mail::assertNothingSent();
    }
}
