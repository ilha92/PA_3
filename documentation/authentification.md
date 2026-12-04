# Authentification

Premiere doc que je fait prenez l'habitude d'en faire en vrai :D

La connexion et l'inscription utilisent **Laravel Breeze** en mode API, avec **Sanctum** pour la session. Les écrans sont dans le frontend Solid, pas dans Blade.

## Commandes

À lancer dans `backend/` (ou dans le conteneur backend) :

```bash
composer require laravel/breeze --dev
php artisan breeze:install api
php artisan migrate
```

`breeze:install api` crée les contrôleurs, les routes et la config Sanctum. Il ne génère pas de pages React ou Vue : le frontend du projet reste celui de `frontend/`.

## Parcours

| Écran | Adresse | Route Laravel |
| --- | --- | --- |
| Inscription | `/register` | `POST /register` |
| Connexion | `/login` | `POST /login` |
| Code de confirmation | `/verify-email?email=...` | `POST /register/verify`, `POST /register/resend` |
| Mot de passe oublié | `/forgot-password` | `POST /forgot-password`, `POST /reset-password` |
| Déconnexion | bouton dans la barre | `POST /logout` |
| Utilisateur courant | — | `GET /api/user` |

Le mot de passe doit faire au moins 8 caractères. Après une connexion réussie, ou après la confirmation du code d'inscription, Laravel ouvre une session (cookie). Le frontend l'envoie avec `credentials: 'include'`.

Avant `POST /login`, `/register` et `/logout`, le frontend appelle `GET /sanctum/csrf-cookie` et renvoie le jeton dans l'en-tête `X-XSRF-TOKEN`.

## Fichiers utiles

Côté Laravel, seuls trois fichiers servent aux écrans actuels :

- `backend/app/Http/Controllers/Auth/RegisteredUserController.php` — créer un compte
- `backend/app/Http/Controllers/Auth/AuthenticatedSessionController.php` — connecter et déconnecter
- `backend/app/Http/Requests/Auth/LoginRequest.php` — vérifier l'e-mail, le mot de passe, et limiter les essais

Les codes par e-mail ont ajouté :

- `backend/app/Http/Controllers/Auth/RegistrationCodeController.php` — vérifier le code d'inscription et le renvoyer
- `backend/app/Http/Controllers/Auth/PasswordResetCodeController.php` — envoyer le code « mot de passe oublié »
- `backend/app/Http/Controllers/Auth/NewPasswordController.php` — changer le mot de passe avec le code
- `backend/app/Services/EmailCodeService.php` — créer, envoyer et vérifier un code
- `backend/app/Mail/CodeMail.php` et `backend/resources/views/emails/code.blade.php` — le mail
- `backend/app/Models/EmailCode.php` — la table `email_codes`

Côté frontend :

- `frontend/src/pages/Auth.tsx` — les deux formulaires (connexion, inscription)
- `frontend/src/pages/VerifyEmail.tsx` — saisir le code reçu à l'inscription
- `frontend/src/pages/ForgotPassword.tsx` — mot de passe oublié en deux étapes
- `frontend/src/services/auth.ts` — les appels HTTP
- `frontend/src/auth.tsx` — l'utilisateur connecté, partagé dans l'application

## Session entre les deux ports

Le site est sur `localhost:5173`, l'API sur `localhost:8000`. Pour que le cookie de session soit accepté, `backend/.env` contient :

```env
SESSION_DOMAIN=localhost
SANCTUM_STATEFUL_DOMAINS=localhost:5173,127.0.0.1:5173,localhost:8000,127.0.0.1:8000
FRONTEND_URL=http://localhost:5173
```

`FRONTEND_URL` est aussi l'origine autorisée par le CORS (`backend/config/cors.php`), avec `supports_credentials` à `true`.

## Codes par e-mail

L'e-mail est confirmé par un **code à 6 chiffres** (pas un lien), pour l'inscription comme pour le mot de passe oublié.

**Inscription :**

1. `POST /register` crée le compte **non vérifié**, envoie le code et ne connecte pas l'utilisateur.
2. Le site affiche la page « Confirme ton e-mail ».
3. `POST /register/verify` avec l'e-mail et le code : si c'est bon, le compte est confirmé et connecté.
4. Tant que l'e-mail n'est pas confirmé, `POST /login` est refusé. Si le mot de passe est bon, un nouveau code est envoyé et le site ouvre la page du code.

**Mot de passe oublié :**

1. `POST /forgot-password` envoie un code. La réponse est toujours la même, que l'e-mail ait un compte ou non : on ne révèle pas qui est inscrit.
2. `POST /reset-password` avec l'e-mail, le code et le nouveau mot de passe. Un bon code prouve aussi que l'adresse est la sienne : le compte devient vérifié.

**Règles :**

| Règle | Valeur |
| --- | --- |
| Format | 6 chiffres |
| Stockage | haché dans `email_codes` (comme un mot de passe), jamais en clair |
| Durée | 10 minutes |
| Essais | 5 mauvais essais, puis le code est supprimé |
| Usage | un code ne sert qu'une fois, et seulement pour son type (inscription ou mot de passe) |
| Renvoi | un envoi par minute et par e-mail |

Les constantes sont en haut de `EmailCodeService.php`. Les tests sont dans `backend/tests/Feature/Auth/`.

## Lire les mails en développement

Docker Compose lance **Mailpit**, un faux serveur de mails : aucun vrai mail n'est envoyé. Les codes se lisent sur http://localhost:8025. Il n'y a rien à configurer.

Les comptes créés **avant** les codes ne sont pas vérifiés : à leur première connexion, ils reçoivent un code (dans Mailpit en local).
