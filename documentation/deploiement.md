# Déploiement en production (VPS)

Le site tourne sur un VPS avec Docker. Trois conteneurs sont lancés par `compose.prod.yaml` :

| Service   | Rôle                                                              | Accessible de l'extérieur |
| --------- | ----------------------------------------------------------------- | ------------------------- |
| `web`     | nginx : sert le site compilé et envoie l'API au backend           | oui (port 80)             |
| `backend` | Laravel avec PHP-FPM                                              | non                       |
| `db`      | PostgreSQL, données conservées dans le volume `db-data`           | non                       |

Le site et l'API sont sur le **même domaine** : nginx envoie `/api`, `/sanctum`, `/logout` et les `POST` de connexion au backend, et tout le reste au site. Il n'y a donc pas de problème de CORS.

## Les fichiers

- `Dockerfile` : étapes `backend-prod`, `frontend-build` et `frontend-prod` (les étapes `backend` et `frontend` restent pour le développement).
- `compose.prod.yaml` : les trois services.
- `deploy/nginx/` : la configuration nginx.
- `.env.production.example` : le modèle de configuration (aucun secret dedans).
- `.dockerignore` : empêche de copier `.env`, `vendor` et `.git` dans les images.

## Premier déploiement

À faire sur le serveur, dans le dossier du projet.

1. Récupérer le code : `git clone <adresse du dépôt> && cd PA_3`
2. Créer la configuration : `cp .env.production.example .env.production`
3. Remplir `.env.production` :
   - `APP_KEY` : `echo "base64:$(openssl rand -base64 32)"`
   - `DB_PASSWORD` : `openssl rand -base64 32`
   - `APP_URL`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS`, `FRONTEND_URL` : remplacer `exemple.fr` par le vrai domaine
   - `TWITCH_CLIENT_ID` et `TWITCH_CLIENT_SECRET` : les clés du catalogue
4. Construire et lancer : `docker compose -f compose.prod.yaml --env-file .env.production up -d --build`
5. Créer les tables : `docker compose -f compose.prod.yaml --env-file .env.production exec backend php artisan migrate --force`
6. Remplir le catalogue : `docker compose -f compose.prod.yaml --env-file .env.production exec backend php artisan games:import`

Pour taper moins, on peut définir un raccourci : `alias dcp='docker compose -f compose.prod.yaml --env-file .env.production'`.

## Mettre à jour le site

```bash
git pull
docker compose -f compose.prod.yaml --env-file .env.production up -d --build
docker compose -f compose.prod.yaml --env-file .env.production exec backend php artisan migrate --force
```

Si on change `.env.production`, il faut recréer le backend : `up -d --force-recreate backend` (la configuration est mise en cache au démarrage).

## Voir les journaux

```bash
docker compose -f compose.prod.yaml --env-file .env.production logs -f backend
docker compose -f compose.prod.yaml --env-file .env.production logs -f web
```

## Sauvegarder et restaurer la base

```bash
# Sauvegarde
docker compose -f compose.prod.yaml --env-file .env.production exec -T db pg_dump -U replay replay > sauvegarde.sql

# Restauration
docker compose -f compose.prod.yaml --env-file .env.production exec -T db psql -U replay replay < sauvegarde.sql
```

Les données sont aussi dans le volume Docker `db-data` : elles survivent à `docker compose down`, mais **pas** à `docker compose down -v` (le `-v` supprime les volumes).

## HTTPS (à mettre en place avec le nom de domaine)

La configuration nginx actuelle écoute en HTTP (port 80). **Avant d'ouvrir le site au public**, il faut ajouter HTTPS (certificat Let's Encrypt) et ouvrir le port 443. En production, garder `SESSION_SECURE_COOKIE=true` : le cookie de connexion ne sera alors envoyé qu'en HTTPS. Sans HTTPS, la connexion ne fonctionne pas avec ce réglage.

## Sécurité : à ne pas oublier

- `.env.production` ne doit **jamais** être commité (il est ignoré par Git).
- `APP_DEBUG=false` en production.
- Seul le port de `web` est publié : ni la base ni le backend ne sont joignables de l'extérieur.
- Le pare-feu du serveur ne doit ouvrir que les ports 22 (SSH), 80 et 443.
- Le secret Twitch qui avait été commité dans `.env.example` doit être **régénéré** sur https://dev.twitch.tv/console.

## Tester en local avant de déployer

On peut lancer la production sur son ordinateur, sur un autre port, sans toucher au développement :

```bash
cp .env.production.example .env.production
# remplir APP_KEY et DB_PASSWORD, puis mettre : APP_URL=http://localhost:8080,
# SESSION_DOMAIN=localhost, SESSION_SECURE_COOKIE=false, SANCTUM_STATEFUL_DOMAINS=localhost:8080,
# FRONTEND_URL=http://localhost:8080 et WEB_PORT=8080
docker compose -f compose.prod.yaml --env-file .env.production up -d --build
```

Le site est alors sur http://localhost:8080. Pour tout supprimer : `docker compose -f compose.prod.yaml --env-file .env.production down -v`.
