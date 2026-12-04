#!/bin/sh
# Sauvegarde la base PostgreSQL de production dans ~/backups, et garde les 7 derniers jours.
# Usage : deploy/backup-db.sh   (à lancer depuis n'importe où, par exemple avec cron)

# Arrêter le script à la première erreur.
set -eu

# On se place dans le dossier du projet (le dossier au-dessus de deploy/).
cd "$(dirname "$0")/.."

BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_DAYS="${KEEP_DAYS:-7}"
FILE="$BACKUP_DIR/replay-$(date +%Y-%m-%d_%H%M).sql.gz"

# On lit seulement le nom de la base et de l'utilisateur dans .env.production.
DB_USERNAME=$(grep '^DB_USERNAME=' .env.production | cut -d= -f2-)
DB_DATABASE=$(grep '^DB_DATABASE=' .env.production | cut -d= -f2-)

# Les sauvegardes ne doivent être lisibles que par nous.
mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
umask 077

# pg_dump produit un fichier SQL, qu'on compresse tout de suite.
docker compose -f compose.prod.yaml --env-file .env.production exec -T db \
  pg_dump -U "$DB_USERNAME" "$DB_DATABASE" | gzip > "$FILE"

# Une sauvegarde vide ou illisible est pire que pas de sauvegarde : on la supprime et on échoue.
if ! gzip -t "$FILE" || [ "$(gzip -dc "$FILE" | wc -c)" -lt 1000 ]; then
  rm -f "$FILE"
  echo "ERREUR : la sauvegarde est vide ou corrompue." >&2
  exit 1
fi

# On supprime les sauvegardes plus vieilles que KEEP_DAYS jours.
find "$BACKUP_DIR" -name 'replay-*.sql.gz' -mtime +"$KEEP_DAYS" -delete

echo "$(date '+%Y-%m-%d %H:%M') OK : $FILE ($(du -h "$FILE" | cut -f1))"
