# Déploiement en production (VPS)

Le site tourne sur un VPS avec Docker. Trois conteneurs sont lancés par `compose.prod.yaml` :

| Service   | Rôle                                                              | Accessible de l'extérieur |
| --------- | ----------------------------------------------------------------- | ------------------------- |
| `web`     | nginx : sert le site compilé et envoie l'API au backend           | oui (port 80)             |
| `backend` | Laravel avec PHP-FPM                                              | non                       |
| `db`      | PostgreSQL, données conservées dans le volume `db-data`           | non                       |

Le site et l'API sont sur le **même domaine** : nginx envoie `/api`, `/sanctum`, `/logout` et les `POST` de connexion au backend, et tout le reste au site. Il n'y a donc pas de problème de CORS.

## Notre déploiement

| Élément | Valeur |
| --- | --- |
| Adresse du site | https://replay-jeux.com (`www.replay-jeux.com` redirige vers cette adresse) |
| Serveur | VPS OVHcloud (Ubuntu), utilisateur `ilias`, connexion SSH par clé uniquement |
| Dossier du projet sur le serveur | `~/PA_3` (branche `main`) |
| Sauvegardes | `~/backups`, chaque nuit à 3 h UTC |
| Nom de domaine | `replay-jeux.com`, acheté chez OVHcloud |
| Certificat HTTPS | Let's Encrypt pour `replay-jeux.com` et `www.replay-jeux.com`, renouvelé automatiquement |

Le domaine se gère dans l'espace client OVHcloud : **Web Cloud**, **Noms de domaine**, `replay-jeux.com`, onglet **Zone DNS**. Deux enregistrements `A` pointent vers l'IP du serveur : un pour le domaine, un pour `www`. Il n'y a pas d'enregistrement `AAAA`, car le serveur n'a pas d'adresse IPv6.

Le domaine est loué **pour un an** : il faut le renouveler chez OVHcloud avant sa date d'expiration, sinon le site devient inaccessible et le nom peut être racheté par quelqu'un d'autre. L'ancienne adresse `replay-jeux.duckdns.org` n'est plus utilisée.

## Les fichiers

- `Dockerfile` : étapes `backend-prod`, `frontend-build` et `frontend-prod` (les étapes `backend` et `frontend` restent pour le développement).
- `compose.prod.yaml` : les trois services.
- `deploy/nginx/` : la configuration nginx (`app-common.conf` : règles communes, `default.conf` : HTTP, `https.conf.template` : HTTPS).
- `compose.https.yaml` : s'ajoute à `compose.prod.yaml` pour activer HTTPS.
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

Pour taper moins, on peut définir un raccourci : `alias dcp='docker compose -f compose.prod.yaml --env-file .env.production'`. Une fois HTTPS activé (voir plus bas), il faut ajouter `-f compose.https.yaml` dans ce raccourci.

## Mettre à jour le site

**Attention :** en production, le site tourne avec HTTPS, donc il faut toujours ajouter `-f compose.https.yaml`. Sans lui, le conteneur `web` est recréé sans HTTPS et le site ne répond plus en HTTPS.

```bash
git pull
alias dcp='docker compose -f compose.prod.yaml -f compose.https.yaml --env-file .env.production'
dcp up -d --build
dcp exec backend php artisan migrate --force
```

Si on change `.env.production`, il faut recréer le backend : `up -d --force-recreate backend` (la configuration est mise en cache au démarrage).

## Voir les journaux

```bash
docker compose -f compose.prod.yaml --env-file .env.production logs -f backend
docker compose -f compose.prod.yaml --env-file .env.production logs -f web
```

## Sauvegarder et restaurer la base

### Sauvegarde automatique (chaque nuit)

Le script `deploy/backup-db.sh` copie la base dans `~/backups/replay-AAAA-MM-JJ_HHMM.sql.gz`, vérifie que le fichier n'est pas vide, et supprime les copies de plus de 7 jours. Pour le lancer toutes les nuits à 3 h, ajouter une ligne dans le `crontab` de l'utilisateur du projet (sans `sudo`) :

```bash
(crontab -l 2>/dev/null; echo "0 3 * * * $HOME/PA_3/deploy/backup-db.sh >> $HOME/backups/backup.log 2>&1") | crontab -
crontab -l    # pour vérifier
```

Pour faire une sauvegarde tout de suite : `~/PA_3/deploy/backup-db.sh`.

### Copier les sauvegardes hors du serveur

Une sauvegarde qui reste sur le serveur ne protège pas si le serveur est perdu. Depuis son ordinateur, récupérer régulièrement les copies :

```bash
scp -i ~/.ssh/CLE UTILISATEUR@IP:backups/replay-*.sql.gz ~/sauvegardes-replay/
```

### Restaurer

**Attention : la restauration remplace les données actuelles.** Arrêter d'abord le site, puis recréer la base vide avant de charger la sauvegarde :

```bash
dcp stop web backend
dcp exec -T db psql -U replay -d postgres -c "DROP DATABASE replay;" -c "CREATE DATABASE replay;"
gunzip -c ~/backups/replay-AAAA-MM-JJ_HHMM.sql.gz | dcp exec -T db psql -U replay -d replay
dcp start backend web
```

(`dcp` est le raccourci défini dans la section HTTPS.)

### Tester une sauvegarde sans toucher au site

Une sauvegarde jamais testée n'est pas une vraie sauvegarde. On peut la charger dans une base temporaire à côté de la vraie :

```bash
dcp exec -T db psql -U replay -d postgres -c "CREATE DATABASE test_restauration;"
gunzip -c ~/backups/replay-AAAA-MM-JJ_HHMM.sql.gz | dcp exec -T db psql -U replay -d test_restauration -q
dcp exec -T db psql -U replay -d test_restauration -c "SELECT count(*) FROM games;"
dcp exec -T db psql -U replay -d postgres -c "DROP DATABASE test_restauration;"
```

Les données sont aussi dans le volume Docker `db-data` : elles survivent à `docker compose down`, mais **pas** à `docker compose down -v` (le `-v` supprime les volumes).

## HTTPS (certificat Let's Encrypt)

HTTPS se met en plus de la configuration de base, avec le fichier `compose.https.yaml`. Il ouvre le port 443, redirige tout le trafic HTTP vers HTTPS et charge le certificat. Le cookie de connexion (`SESSION_SECURE_COOKIE=true`) n'est envoyé qu'en HTTPS : **sans HTTPS, la connexion ne fonctionne pas**.

Dans `.env.production`, `SERVER_NAME` doit contenir le domaine, sans `https://`.

### Créer le certificat (une seule fois)

Le domaine doit déjà pointer vers l'IP du serveur, et les ports 80 et 443 doivent être ouverts dans le pare-feu. Avec un vrai nom de domaine, il faut aussi un enregistrement `A` pour `www.TON_DOMAINE` (même IP), et le certificat doit couvrir les deux noms : voir « L'adresse avec www » plus bas. À lancer **dans le dossier du projet**, avant le premier `up` (le port 80 doit être libre). Remplacer `TON_EMAIL` et `TON_DOMAINE` :

```bash
sudo apt install -y certbot
sudo certbot certonly --standalone -d TON_DOMAINE -m TON_EMAIL --agree-tos --no-eff-email \
  --pre-hook "docker compose --project-directory $PWD -f $PWD/compose.prod.yaml -f $PWD/compose.https.yaml --env-file $PWD/.env.production stop web || true" \
  --post-hook "docker compose --project-directory $PWD -f $PWD/compose.prod.yaml -f $PWD/compose.https.yaml --env-file $PWD/.env.production start web || true"
```

Les deux `--hook` sont enregistrés par certbot : à chaque renouvellement, nginx est arrêté quelques secondes puis redémarré. Ils commencent par `docker` et non par `cd`, car certbot exige que le premier mot soit un programme (et non une commande interne du shell).

### Renouvellement automatique

Le certificat dure 90 jours. Le paquet `certbot` installe un minuteur qui tente le renouvellement tout seul. On peut le tester sans risque (cela arrête nginx quelques secondes) :

```bash
sudo certbot renew --dry-run
```

### L'adresse avec `www`

Avec un vrai nom de domaine (par exemple `replay-jeux.com`), les visiteurs peuvent aussi taper `www.replay-jeux.com`. Pour que ça marche sans avertissement :

1. **DNS** : ajouter chez le registrar un enregistrement `A` pour `www` vers l'IP du serveur. Vérifier avec `dig +short www.TON_DOMAINE`.
2. **Certificat** : il doit couvrir les deux noms. Sur le serveur, dans le dossier du projet (le site est coupé quelques secondes) :

   ```bash
   sudo certbot certonly --standalone --expand -d TON_DOMAINE -d www.TON_DOMAINE \
     --pre-hook "docker compose --project-directory $PWD -f $PWD/compose.prod.yaml -f $PWD/compose.https.yaml --env-file $PWD/.env.production stop web || true" \
     --post-hook "docker compose --project-directory $PWD -f $PWD/compose.prod.yaml -f $PWD/compose.https.yaml --env-file $PWD/.env.production start web || true"
   ```

   Le certificat garde le même dossier (`/etc/letsencrypt/live/TON_DOMAINE/`). On le vérifie avec `sudo certbot certificates` : les deux noms doivent apparaître dans « Domains ».
3. **Redirection** : nginx renvoie `www.TON_DOMAINE` vers `TON_DOMAINE` (voir `deploy/nginx/https.conf.template`). La connexion et les cookies n'existent que sur l'adresse sans `www`. Après un `git pull`, recréer nginx : `dcp up -d --force-recreate web`.

Sans le certificat pour `www`, le navigateur affiche « Non sécurisé » avant même la redirection. Avec un sous-domaine DuckDNS, `www.` n'existe pas : cette étape ne concerne que les vrais domaines.

### Lancer le site avec HTTPS

Pour taper moins, définir un raccourci : `alias dcp='docker compose -f compose.prod.yaml -f compose.https.yaml --env-file .env.production'`. Les commandes de cette page deviennent alors `dcp up -d --build`, `dcp logs -f backend`, etc.

```bash
dcp up -d --build
dcp exec backend php artisan migrate --force
```

### Tester HTTPS en local

Avec un faux certificat auto-signé (le navigateur affichera un avertissement) :

```bash
mkdir -p /tmp/fakecert/live/localhost
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj "/CN=localhost" \
  -keyout /tmp/fakecert/live/localhost/privkey.pem -out /tmp/fakecert/live/localhost/fullchain.pem
# Dans .env.production : SERVER_NAME=localhost, HTTPS_PORT=8443, APP_URL=https://localhost:8443,
# SANCTUM_STATEFUL_DOMAINS=localhost:8443, FRONTEND_URL=https://localhost:8443, SESSION_SECURE_COOKIE=true
LETSENCRYPT_DIR=/tmp/fakecert docker compose -f compose.prod.yaml -f compose.https.yaml --env-file .env.production up -d --build
```

Le site est alors sur https://localhost:8443.

## Changer de nom de domaine

À faire quand on passe à un autre nom (vrai domaine acheté, autre sous-domaine DuckDNS…). Le site actuel reste en ligne tant que le nouveau certificat n'est pas obtenu.

1. **Faire pointer le nouveau nom vers l'IP du serveur** (enregistrement `A` chez le registrar, ou champ « current ip » sur DuckDNS). Pour un vrai domaine, ajouter aussi `www`. Vérifier avec `dig +short NOUVEAU_NOM` (et `www.NOUVEAU_NOM`). Chez OVH, supprimer l'enregistrement `AAAA` du domaine s'il existe : le serveur n'a pas d'adresse IPv6.
2. **Créer le certificat du nouveau nom** (le site est coupé une dizaine de secondes). Le compte Let's Encrypt existe déjà, pas besoin de l'e-mail. Avec un vrai domaine, ajouter `-d www.NOUVEAU_NOM` (sinon `www` affiche « Non sécurisé »). Le nom doit être complet, avec l'extension (`.com`, `.fr`…) :

   ```bash
   cd ~/PA_3
   sudo certbot certonly --standalone -d NOUVEAU_NOM --agree-tos --no-eff-email \
     --pre-hook "docker compose --project-directory $PWD -f $PWD/compose.prod.yaml -f $PWD/compose.https.yaml --env-file $PWD/.env.production stop web || true" \
     --post-hook "docker compose --project-directory $PWD -f $PWD/compose.prod.yaml -f $PWD/compose.https.yaml --env-file $PWD/.env.production start web || true"
   ```

3. **Changer le nom dans `.env.production`** : `APP_URL`, `SESSION_DOMAIN`, `SANCTUM_STATEFUL_DOMAINS`, `FRONTEND_URL` et `SERVER_NAME`. Garder une copie avant (`cp .env.production .env.production.bak`) pour pouvoir revenir en arrière, et la supprimer ensuite (elle contient des secrets).
4. **Redémarrer le backend et nginx** (la configuration est lue au démarrage) :

   ```bash
   dcp up -d --force-recreate backend web
   ```

5. **Vérifier** que `https://NOUVEAU_NOM` répond, puis supprimer le certificat de l'ancien nom, qui serait renouvelé pour rien :

   ```bash
   sudo certbot delete --cert-name ANCIEN_NOM
   ```

Les sessions ouvertes sont invalidées au changement (le domaine des cookies change) : les utilisateurs devront se reconnecter. L'ancienne adresse affichera un avertissement de certificat.

Si l'adresse ne s'ouvre pas tout de suite dans le navigateur alors que `dig @1.1.1.1 NOUVEAU_NOM` répond, c'est le cache DNS local (l'ancienne adresse est encore mémorisée) : lancer `resolvectl flush-caches`, redémarrer le navigateur, ou attendre quelques minutes.

## Donner l'accès au serveur à un coéquipier

Chaque personne a **son propre compte** et **sa propre clé SSH**. On ne partage jamais un compte, une clé ni un mot de passe : les connexions par mot de passe sont désactivées sur le serveur, et le mot de passe de l'administrateur est aussi son mot de passe `sudo`.

### Créer le compte (par l'administrateur, avec `sudo`)

**Méthode simple : utiliser la clé publique de GitHub.** Le coéquipier doit avoir une clé SSH sur son compte GitHub (*Settings → SSH and GPG keys*). Elles sont publiques à l'adresse `https://github.com/PSEUDO-GITHUB.keys`.

```bash
sudo adduser --disabled-password --gecos "" prenom
sudo -u prenom -H ssh-import-id-gh pseudo-github
sudo ssh-keygen -lf /home/prenom/.ssh/authorized_keys
```

- `--disabled-password` crée un compte sans mot de passe : connexion par clé uniquement, et **pas de `sudo`**.
- `ssh-import-id-gh` installe **toutes** les clés du profil GitHub. Si la personne en a d'anciennes qu'elle n'utilise plus, lui demander de les supprimer de GitHub avant.
- La dernière commande affiche les empreintes installées : la personne doit toutes les reconnaître (`ssh-keygen -lf ~/.ssh/id_ed25519.pub` chez elle). `ssh-import-id` est installé par défaut sur Ubuntu, sinon `sudo apt install ssh-import-id`.

**Méthode manuelle** (pas de clé sur GitHub) : la personne crée une clé avec `ssh-keygen -t ed25519 -C "prenom-pa3"` et envoie la ligne de `~/.ssh/id_ed25519.pub` (la clé **publique**, jamais le fichier sans `.pub`). Ensuite :

```bash
sudo adduser --disabled-password --gecos "" prenom
sudo mkdir -p /home/prenom/.ssh
echo 'ssh-ed25519 AAAA...clé-publique... prenom-pa3' | sudo tee /home/prenom/.ssh/authorized_keys
sudo chown -R prenom:prenom /home/prenom/.ssh
sudo chmod 700 /home/prenom/.ssh && sudo chmod 600 /home/prenom/.ssh/authorized_keys
```

### Se connecter (par le coéquipier)

```bash
ssh prenom@IP_DU_SERVEUR
```

À la toute première connexion, SSH demande de confirmer le serveur. **Avant de répondre `yes`, vérifier que l'empreinte affichée est celle du serveur.** Si elle est différente, ne pas continuer : quelqu'un peut se faire passer pour le serveur. L'administrateur la lit avec :

```bash
ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
```

(Elle change si le serveur est réinstallé.)

### Quels droits donner

| Niveau | Ce que la personne peut faire | Comment |
| --- | --- | --- |
| **Compte simple** (par défaut) | Se connecter, mais ni Docker ni `sudo` : elle ne voit ni les journaux du site ni les secrets | rien de plus |
| **Docker** | Voir les journaux, redémarrer, déployer. **Presque les droits `root`** : elle peut lire `.env.production` (les secrets) | `sudo usermod -aG docker prenom` |
| **Administrateur** | Tout faire sur le serveur | à éviter |

Le dossier du projet est dans le dossier personnel de l'administrateur, que les autres comptes ne peuvent pas lire. Une personne qui doit déployer aurait besoin que le projet soit déplacé dans un dossier partagé par un groupe.

Pour un projet de groupe, **limiter l'accès à une ou deux personnes** : les autres proposent des PR sur GitHub, et celui qui a l'accès déploie avec `git pull`.

### Retirer quelqu'un

```bash
sudo userdel -r prenom
```

Le compte, ses clés et son dossier disparaissent. Il faut le faire quand la personne n'a plus besoin d'accès (fin du projet, par exemple).

## Envoyer les mails (Gmail)

Le site envoie des mails avec un code (inscription, mot de passe oublié). Le serveur OVH bloque l'envoi direct (port 25), donc on passe par **Gmail** en SMTP.

**Une seule fois, dans le compte Gmail qui enverra les mails :**

1. Activer la **validation en 2 étapes** : https://myaccount.google.com/security
2. Créer un **mot de passe d'application** : https://myaccount.google.com/apppasswords (nom : `Replay`). Google affiche 16 caractères : les copier sans les espaces. Ce n'est **pas** le mot de passe du compte.

**Sur le serveur**, ouvrir `.env.production` (`nano .env.production`) et remplir les lignes `MAIL_*` (modèle dans `.env.production.example`) :

```env
MAIL_MAILER=smtp
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=adresse@gmail.com
MAIL_PASSWORD=le_mot_de_passe_d_application
MAIL_FROM_ADDRESS=adresse@gmail.com
MAIL_FROM_NAME=Replay
```

Puis recréer le backend (la configuration est mise en cache au démarrage) et lancer la migration :

```bash
dcp up -d --build
dcp exec backend php artisan migrate --force
dcp up -d --force-recreate backend
```

**À savoir :**

- Le mot de passe d'application est un secret : il reste dans `.env.production`, jamais sur GitHub ni dans une discussion.
- `MAIL_FROM_ADDRESS` doit être l'adresse Gmail elle-même, sinon Google la remplace.
- Gmail permet environ 500 mails par jour : largement assez pour le projet.
- Les mails partent de l'adresse Gmail, pas d'une adresse `@replay-jeux.com`. Un compte Gmail récent peut voir ses premiers mails arriver dans les **spams** : penser à regarder ce dossier pendant les tests. Envoyer depuis `@replay-jeux.com` demanderait un service d'envoi et des enregistrements SPF/DKIM dans la zone DNS OVH.
- En cas de problème, `dcp logs backend` montre l'erreur d'envoi.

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
