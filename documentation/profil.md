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

## Profil public

La page `/users/{id}`, ouverte depuis la recherche de joueurs, montre le profil de n'importe quel joueur, même sans être connecté. Elle affiche les mêmes blocs que `/profile`, en lecture seule. Les emplacements de favoris vides ne sont pas affichés, et le bloc des favoris disparaît si le joueur n'en a choisi aucun. Un joueur connecté qui ouvre sa propre page est redirigé vers `/profile`.

## Abonnements

Sur le profil d'un autre joueur, le bouton « Suivre » permet de s'abonner. Il devient alors « Abonné », et un nouveau clic désabonne. Un visiteur non connecté qui clique est envoyé vers la page de connexion. Les statistiques de chaque profil affichent le nombre d'abonnés et d'abonnements.

Les deux pages utilisent les mêmes composants : `ProfileHeader` pour l'en-tête, `ProfileSections` pour les favoris, l'activité et les jeux. Les boutons de modification n'apparaissent que si la page leur donne les actions à faire.

## Base de données

Migration `2026_12_03_120000_add_profile_to_users_table.php` :

- Table `users` : ajout de `bio` (300 caractères, facultatif), `banner_path` et `avatar_path` (chemins des images, facultatifs).
- Table `favorite_games` : `user_id`, `game_id`, `position` (1 à 4). Clé primaire sur `user_id` + `game_id`. Les favoris sont supprimés avec l'utilisateur ou le jeu.

Migration `2026_12_11_120000_create_follows_table.php` :

- Table `follows` : `follower_id` suit `followed_id` (deux utilisateurs). Clé primaire sur les deux : on ne suit un joueur qu'une fois. Les abonnements sont supprimés avec l'un ou l'autre compte.

Migration `2026_12_14_120000_add_ambiance_to_users_table.php` :

- Colonne `ambiance` sur `users` : thème audio choisi dans le menu ⌘M / Ctrl+M (défaut `none`). Détail dans [command-menu.md](command-menu.md).

## API

Connexion obligatoire, sauf pour les trois routes `/api/users/{id}`.

| Méthode  | Adresse                            | Rôle                                                                     |
| -------- | ---------------------------------- | ------------------------------------------------------------------------ |
| `GET`    | `/api/profile`                     | Profil complet : nom, description, images, statistiques, favoris, activité |
| `GET`    | `/api/users/{id}`                  | Même profil pour n'importe quel joueur, dans `data` (jamais l'e-mail)    |
| `GET`    | `/api/users/{id}/library?status=`  | Jeux suivis par ce joueur, filtre de statut facultatif                   |
| `POST`   | `/api/users/{id}/follow`           | Suivre ce joueur (impossible de se suivre soi-même : `422`)              |
| `DELETE` | `/api/users/{id}/follow`           | Ne plus suivre ce joueur                                                 |
| `PUT`    | `/api/profile`                     | Modifier `name` (obligatoire) et `bio` (300 caractères max)              |
| `DELETE` | `/api/profile`                     | Supprimer le compte ; demande `password` et ferme la session             |
| `PUT`    | `/api/profile/favorites`           | Enregistrer `favorites`, liste ordonnée d'id de jeux (4 max, sans doublon) |
| `PUT`    | `/api/profile/ambiance`            | Enregistrer le thème audio (`ambiance` : `none` ou un id de thème autorisé) |
| `POST`   | `/api/profile/{banner\|avatar}`    | Importer une image (champ `image`, JPG, PNG ou WebP, 2 Mo max)           |
| `DELETE` | `/api/profile/{banner\|avatar}`    | Retirer l'image                                                          |
| `GET`    | `/api/users/{id}/{banner\|avatar}` | Route publique qui sert l'image                                          |

Les deux profils sont construits par `ProfileResource`. `stats` contient aussi `followers` et `following`, et `isFollowing` vaut vrai si le joueur connecté suit ce profil (faux pour un visiteur). Les routes d'écriture, abonnements compris, renvoient le profil complet, que le frontend affiche directement. Un mauvais mot de passe à la suppression renvoie une erreur `422` et le compte reste intact. La suppression efface aussi les notes, avis, favoris et images de l'utilisateur.

## Images

Les images sont stockées par Laravel dans `backend/storage/app/private/banners` et `avatars`, et servies par la route publique ci-dessus. En production, ce dossier est dans le volume `backend-storage` : aucune configuration nginx n'est nécessaire. L'adresse de l'image change à chaque modification du profil, ce qui permet au navigateur de la garder en cache sans afficher une ancienne version.

## Fichiers utiles

- `backend/app/Http/Controllers/ProfileController.php`, `PublicProfileController.php` et `FollowController.php`
- `backend/app/Http/Resources/ProfileResource.php`
- `backend/tests/Feature/ProfileTest.php`, `PublicProfileTest.php` et `FollowTest.php`
- `frontend/src/services/profile.ts`
- `frontend/src/pages/Profile.tsx` et `PublicProfile.tsx`
- `frontend/src/components/profile/` : en-tête, favoris et activité, fenêtre d'édition, choix d'un favori, liste des jeux suivis

## Installer

```bash
docker compose exec backend php artisan migrate
```
