FROM php:8.4-cli AS backend

# libpq pour pdo_pgsql, git et unzip pour Composer.
RUN apt-get update \
  && apt-get install -y --no-install-recommends libpq-dev git unzip \
  && docker-php-ext-install pdo_pgsql \
  && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

EXPOSE 8000

# Le code est monte en volume : on installe les dependances au demarrage.
# --no-reload : sinon `artisan serve` jette les variables Docker (DB_*) et retombe sur backend/.env.
CMD ["sh", "-c", "composer install --no-interaction && php artisan serve --no-reload --host=0.0.0.0 --port=8000"]

FROM node:22-alpine AS frontend

WORKDIR /app

EXPOSE 5173

# Le code est monte en volume : on installe les dependances au demarrage.
# `npm ci` plutot que `npm install` pour ne jamais modifier le lockfile.
CMD ["sh", "-c", "npm ci && npm run dev -- --host 0.0.0.0"]
# ---------------------------------------------------------------------------
# Production : backend Laravel avec PHP-FPM (nginx lui envoie les requêtes).
# ---------------------------------------------------------------------------
FROM php:8.4-fpm AS backend-prod

# libpq pour pdo_pgsql, git et unzip pour Composer.
RUN apt-get update \
  && apt-get install -y --no-install-recommends libpq-dev git unzip \
  && docker-php-ext-install pdo_pgsql opcache \
  && rm -rf /var/lib/apt/lists/*

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

# On installe d'abord les dépendances : cette étape est gardée en cache si composer.json ne change pas.
COPY backend/composer.json backend/composer.lock ./
RUN composer install --no-dev --no-interaction --no-scripts --no-autoloader

# Puis on copie le code (le .env est exclu par .dockerignore) et on finalise l'autoloader.
COPY backend/ ./
RUN composer dump-autoload --no-dev --optimize \
  && mkdir -p storage/framework/cache storage/framework/sessions storage/framework/views storage/logs bootstrap/cache \
  && chown -R www-data:www-data storage bootstrap/cache

USER www-data

EXPOSE 9000

# Au démarrage, on met en cache la config et les routes avec les variables du serveur, puis on lance PHP-FPM.
CMD ["sh", "-c", "php artisan config:cache && php artisan route:cache && php-fpm"]

# ---------------------------------------------------------------------------
# Production : on compile le frontend, puis nginx sert les fichiers et envoie l'API au backend.
# ---------------------------------------------------------------------------
FROM node:22-alpine AS frontend-build

WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci

COPY frontend/ ./

# Même domaine que le site : l'API est appelée avec une adresse relative.
ARG VITE_API_URL=/api
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

FROM nginx:1.27-alpine AS frontend-prod

COPY deploy/nginx/default.conf /etc/nginx/conf.d/default.conf
COPY deploy/nginx/php-fastcgi.conf /etc/nginx/php-fastcgi.conf
COPY deploy/nginx/app-common.conf /etc/nginx/app-common.conf
COPY --from=frontend-build /app/dist /usr/share/nginx/html

EXPOSE 80
