# Profil du joueur

La page `/profile` remplace l'ancienne page « Ma bibliothèque » (`/library` y redirige). Le nom de l'utilisateur dans la barre de navigation et le lien « Journal » y mènent.

## Contenu de la page

- Bannière et photo de profil, importables depuis la page. Sans bannière, la page affiche le dégradé du site ; sans photo, l'initiale du nom.
- Nom, date d'inscription et description.
- Statistiques : jeux suivis, terminés, notes, avis.
- 4 jeux favoris, choisis avec une recherche dans le catalogue.
- Activité récente : les 4 derniers jeux notés ou commentés.
- Tous les jeux suivis, filtrables par statut.

Le bouton « Modifier le profil » ouvre une fenêtre pour changer le nom et la description. En bas de cette fenêtre, « Supprimer mon compte » demande le mot de passe avant de tout effacer.

## Base de données

Migration `2026_12_03_120000_add_profile_to_users_table.php` :

- Table `users` : ajout de `bio` (300 caractères, facultatif), `banner_path` et `avatar_path` (chemins des images, facultatifs).
- Table `favorite_games` : `user_id`, `game_id`, `position` (1 à 4). Clé primaire sur `user_id` + `game_id`. Les favoris sont supprimés avec l'utilisateur ou le jeu.

## API

Connexion obligatoire, sauf pour la dernière route.

| Méthode  | Adresse                            | Rôle                                                                     |
| -------- | ---------------------------------- | ------------------------------------------------------------------------ |
| `GET`    | `/api/profile`                     | Profil complet : nom, description, images, statistiques, favoris, activité |
| `PUT`    | `/api/profile`                     | Modifier `name` (obligatoire) et `bio` (300 caractères max)              |
| `DELETE` | `/api/profile`                     | Supprimer le compte ; demande `password` et ferme la session             |
| `PUT`    | `/api/profile/favorites`           | Enregistrer `favorites`, liste ordonnée d'id de jeux (4 max, sans doublon) |
| `POST`   | `/api/profile/{banner\|avatar}`    | Importer une image (champ `image`, JPG, PNG ou WebP, 2 Mo max)           |
| `DELETE` | `/api/profile/{banner\|avatar}`    | Retirer l'image                                                          |
| `GET`    | `/api/users/{id}/{banner\|avatar}` | Route publique qui sert l'image                                          |

Les routes d'écriture renvoient le profil complet, que le frontend affiche directement. Un mauvais mot de passe à la suppression renvoie une erreur `422` et le compte reste intact. La suppression efface aussi les notes, avis, favoris et images de l'utilisateur.

## Images

Les images sont stockées par Laravel dans `backend/storage/app/private/banners` et `avatars`, et servies par la route publique ci-dessus. En production, ce dossier est dans le volume `backend-storage` : aucune configuration nginx n'est nécessaire. L'adresse de l'image change à chaque modification du profil, ce qui permet au navigateur de la garder en cache sans afficher une ancienne version.

## Fichiers utiles

- `backend/app/Http/Controllers/ProfileController.php`
- `backend/tests/Feature/ProfileTest.php`
- `frontend/src/services/profile.ts`
- `frontend/src/pages/Profile.tsx`
- `frontend/src/components/profile/` : en-tête, fenêtre d'édition, choix d'un favori, liste des jeux suivis

## Installer

```bash
docker compose exec backend php artisan migrate
```
