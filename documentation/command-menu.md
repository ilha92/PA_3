# Menu de commande et thèmes audio

Le raccourci **⌘M** (Mac) ou **Ctrl+M** (Windows / Linux) ouvre une fenêtre modale accessible depuis n’importe quelle page. Pour l’instant, elle propose une section **Thèmes** : des cartes carrées qui lancent une musique d’ambiance en boucle, ou **Aucun** pour couper le son.

Le raccourci est ignoré si le curseur est dans un champ de formulaire (`input`, `textarea`, `select`, contenu éditable).

## Comportement

- Un seul flux audio global, en boucle (`frontend/src/lib/ambiance.ts`).
- **Joueur connecté** : le thème choisi est enregistré en base (`users.ambiance`). Au rechargement de la page, `GET /api/user` renvoie cette valeur et la musique reprend après la lecture de la session.
- **Visiteur** : le thème ne joue que pendant la session en cours ; il n’est pas mémorisé au refresh.
- À la déconnexion, le son est coupé (`none`).

## Fichiers statiques

Les pistes MP3 vivent dans `frontend/public/themes/` (servies par Vite à `/themes/...`). **Après avoir ajouté ou déplacé des fichiers dans `public/`, redémarrer le conteneur frontend** : sans cela, Vite peut renvoyer la page HTML au lieu du MP3.

```bash
docker compose restart frontend
```

Pour ajouter un thème : créer l’entrée dans `frontend/src/config/commandMenu.ts` (id, clés i18n, `audioSrc`, `imageSrc` optionnel), ajouter le MP3 dans `public/themes/`, et autoriser le même `id` dans la validation Laravel (`ProfileController::updateAmbiance`).

## Base de données

Migration `2026_12_14_120000_add_ambiance_to_users_table.php` : colonne `ambiance` sur `users`, chaîne 32 caractères, défaut `none`.

Valeurs acceptées : `none`, `frutigeraero`, `greennostalgia`, `ambiance`.

## API

Connexion obligatoire pour l’enregistrement.

| Méthode | Route | Rôle |
| --- | --- | --- |
| `PUT` | `/api/profile/ambiance` | Corps JSON `{ "ambiance": "frutigeraero" }` (ou une autre valeur autorisée). Renvoie `{ "ambiance": "..." }`. |
| `GET` | `/api/user` | Inclut `ambiance` pour l’utilisateur connecté. |
| `GET` | `/api/profile` | Inclut `ambiance` uniquement pour son propre profil (pas sur le profil public des autres). |

## Fichiers frontend

- `frontend/src/config/commandMenu.ts` — sections et items du menu.
- `frontend/src/components/command/CommandMenu.tsx` — modale et cartes.
- `frontend/src/components/command/CommandMenuHost.tsx` — raccourci clavier.
- `frontend/src/lib/ambiance.ts` — lecture audio.
- `frontend/src/auth.tsx` — composant `AmbianceSync` : applique `user.ambiance` après chargement de la session.
- `frontend/src/i18n/locales/fr.json` et `en.json` — clés `commandMenu.themes.*`.