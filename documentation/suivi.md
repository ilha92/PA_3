# Suivi des jeux

Chaque utilisateur connecté peut ajouter un jeu à sa bibliothèque avec un statut et un avis facultatif.

## Statuts

| Valeur      | Affiché         |
| ----------- | --------------- |
| `envie`     | Envie d'y jouer |
| `en_cours`  | En cours        |
| `termine`   | Terminé         |
| `abandonne` | Abandonné       |

## Base de données

Table `game_trackings` : `user_id`, `game_id`, `status`, `review` (texte, facultatif).
Un utilisateur ne peut suivre un jeu qu'une seule fois (clé unique `user_id` + `game_id`).

## API (connexion obligatoire)

| Méthode  | Adresse                    | Rôle                                   |
| -------- | -------------------------- | -------------------------------------- |
| `GET`    | `/api/games/{slug}/tracking` | Lire le statut et l'avis d'un jeu     |
| `PUT`    | `/api/games/{slug}/tracking` | Créer ou modifier (`status`, `review`) |
| `DELETE` | `/api/games/{slug}/tracking` | Retirer le jeu de la bibliothèque     |
| `GET`    | `/api/library?status=`     | Lister ses jeux, filtre facultatif     |

Route publique : `GET /api/users/{id}/library?status=` liste les jeux suivis par n'importe quel joueur. La page profil l'utilise, pour soi comme pour les autres.

Route publique (sans connexion) : `GET /api/games/{slug}/reviews` renvoie les avis écrits de tous les joueurs (nom, statut, avis, date). L'e-mail n'est jamais renvoyé.

## Fichiers utiles

- `backend/app/Http/Controllers/GameTrackingController.php`
- `backend/app/Models/GameTracking.php`
- `frontend/src/services/tracking.ts`
- `frontend/src/components/ui/GameTracking.tsx` (sur la fiche du jeu)
- `frontend/src/components/profile/ProfileLibrary.tsx` (liste des jeux suivis sur la page `/profile`)

## Installer

```bash
docker compose exec backend php artisan migrate
```

## « J'aime » sur les avis

Un joueur connecté peut aimer n'importe quel avis, y compris le sien. Tout le monde voit le nombre de « J'aime ».

- Table `review_likes` : `user_id`, `game_tracking_id` (l'avis aimé). Clé unique sur les deux : on ne peut aimer un avis qu'une fois.
- Si l'avis est supprimé, ses « J'aime » sont supprimés aussi.

| Méthode  | Adresse                   | Rôle                         |
| -------- | ------------------------- | ---------------------------- |
| `POST`   | `/api/reviews/{id}/like`  | Aimer un avis (connexion)    |
| `DELETE` | `/api/reviews/{id}/like`  | Retirer son « J'aime »       |

`GET /api/games/{slug}/reviews` renvoie aussi pour chaque avis : `id`, `likes` (le nombre), et `likedByMe`.

Fichiers : `backend/app/Http/Controllers/ReviewLikeController.php`, `backend/app/Models/ReviewLike.php`, `frontend/src/components/ui/GameReviews.tsx`.
