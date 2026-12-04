# PA_3 — Plateforme de notation et de suivi de jeux vidéo

## 1. Présentation du projet

Développer une plateforme web inspirée de Letterboxd, mais dédiée aux jeux vidéo. L'objectif est de permettre aux utilisateurs de découvrir des jeux, de consulter leurs informations, de les noter et de suivre leurs expériences de jeu.

Le projet doit respecter les bonnes pratiques de développement, privilégier un code propre et maintenable et appliquer les méthodes de travail collaboratives vues en cours.

## 2. Stack technique

- **Backend :** Laravel
- **Frontend :** SolidJS
- **CSS :** Tailwind CSS
- **Base de données :** PostgreSQL
- **Conteneurisation :** Docker
- **Conception UI/UX :** Figma
- **Gestion des tâches :** Trello
- **Déploiement :** OVH, solution à étudier et à confirmer

## 3. Conception et architecture

Avant de commencer le développement :

- Créer les maquettes de l'application sur Figma.
- Définir l'architecture générale du projet.
- Organiser clairement les différentes couches de l'application.
- Définir les échanges entre le frontend SolidJS et le backend Laravel.
- Concevoir une API REST avec Laravel pour gérer les données et les fonctionnalités de l'application.
- Configurer Docker pour faciliter l'installation et garantir un environnement de développement cohérent pour toute l'équipe.
- Définir la structure de la base de données PostgreSQL.

## 4. Fonctionnalités principales

Développer une première version fonctionnelle comprenant notamment :

- Un catalogue de jeux vidéo.
- Une barre de recherche permettant de retrouver des jeux et les utilisateurs
- Des filtres et des tris par catégorie.
- Un système de notation des jeux.
- Des fiches détaillées pour chaque jeu.
- Un système permettant aux utilisateurs de suivre leurs jeux et leurs expériences de jeu.

Les fonctionnalités pourront être précisées et priorisées collectivement avant le début du développement.

### Algorithmes de recherche et de tri

Pour la barre de recherche et les fonctionnalités de filtrage et de tri, réutiliser autant que possible les algorithmes étudiés en cours.

L'objectif est de mettre en pratique les connaissances algorithmiques acquises, tout en conservant des performances satisfaisantes et un code compréhensible.

Éviter d'ajouter de la complexité inutile : choisir les algorithmes adaptés aux besoins réels du projet.

## 5. Organisation et gestion de projet

Utiliser **Trello** pour organiser le travail de l'équipe et suivre l'avancement du projet.

Le tableau Trello devra permettre de :

- Répertorier les fonctionnalités et les tâches dans un backlog.
- Définir les priorités.
- Attribuer les tâches aux membres de l'équipe.
- Définir les échéances et suivre la deadline du projet.
- Suivre l'état d'avancement des tâches : à faire, en cours, en revue et terminé.

## 6. Règles de développement obligatoires

### Git et collaboration

Appliquer rigoureusement les règles suivantes :

- Respecter la convention **Commitizen** pour tous les commits.
- Créer une branche dédiée pour chaque fonctionnalité ou évolution indépendante.
- Effectuer les modifications sur les branches dédiées, et non directement sur la branche principale.
- Créer des Merge Requests pour intégrer les modifications.
- Faire relire les changements avant leur fusion lorsque cela est possible.
- Utiliser des messages de commit clairs, cohérents et conformes à la convention définie par le projet.

### Qualité du code

- Mutualiser le code et éviter toute duplication inutile.
- Privilégier la réutilisation de composants, fonctions et services.
- Respecter les principes de séparation des responsabilités.
- Utiliser ESLint pour analyser et contrôler la qualité du code JavaScript/TypeScript.
- Utiliser Prettier pour harmoniser automatiquement le formatage et l'indentation du code.
- Configurer les outils pour appliquer les mêmes conventions à toute l'équipe.
- Écrire un code lisible, maintenable et cohérent sur toutes les couches de l'application.
- Éviter l'overengineering : ne pas ajouter d'abstractions, de dépendances ou de fonctionnalités qui ne répondent pas à un besoin réel.

### Gestion des styles CSS

**Règle obligatoire : éviter les valeurs CSS arbitraires et les valeurs en pixels écrites directement dans les composants.**

- Utiliser les variables CSS et les tokens de conception pour centraliser les valeurs récurrentes.
- Définir une palette de couleurs, une échelle d'espacement, des tailles de texte et des règles de mise en page cohérentes.
- Exploiter le système de configuration et les classes utilitaires de Tailwind CSS.
- Privilégier les valeurs réutilisables, les unités relatives (`rem`, `%`, `vw`, `vh`) et les unités adaptées au contexte.
- Éviter de répéter des valeurs identiques à plusieurs endroits.
- Assurer une interface responsive sur ordinateur, tablette et mobile.

Toute nouvelle valeur de style doit respecter le système de conception défini. Si une valeur spécifique est réellement nécessaire, l'intégrer proprement au système plutôt que de la disperser dans le code.

## 7. Tests et fiabilité

Lorsque cela est possible, intégrer des tests unitaires afin de vérifier le bon fonctionnement des principales fonctionnalités.

Prioriser notamment :

- Les fonctions de recherche, de filtrage et de tri.
- La logique métier du backend.
- Les validations des données.
- Les endpoints de l'API.
- Les composants ou fonctions frontend qui contiennent une logique importante.

Prévoir également, si le temps le permet, des tests d'intégration pour vérifier les échanges entre les différentes couches de l'application.

## 8. Déploiement

Étudier une solution de déploiement sur OVH.

Prévoir :

- La configuration de l'environnement de production.
- La gestion des variables d'environnement et des secrets.
- Le déploiement du frontend, du backend et de la base de données.
- La persistance des données PostgreSQL.
- La sécurisation de l'API.
- Une procédure claire pour mettre à jour l'application.

Le choix définitif de l'infrastructure OVH sera validé après étude des besoins techniques et du budget.

## 9. Principes directeurs

Tout au long du projet, respecter les principes suivants :

1. **Simplicité :** choisir la solution la plus simple qui répond correctement au besoin.
2. **Mutualisation :** éviter la duplication du code.
3. **Maintenabilité :** produire un code clair, organisé et facile à faire évoluer.
4. **Qualité :** automatiser le formatage et les contrôles de code.
5. **Collaboration :** respecter les branches, les commits et les Merge Requests.
6. **Cohérence visuelle :** centraliser les styles et respecter les maquettes Figma.
7. **Efficacité :** éviter l'overengineering et les optimisations prématurées.
8. **Respect des délais :** organiser les tâches dans Trello et suivre la deadline.

## 10. Résultat attendu

Livrer une application web fonctionnelle, structurée et documentée, reposant sur Laravel, SolidJS, Tailwind CSS, PostgreSQL et Docker.

Le projet devra démontrer la maîtrise de la conception UI/UX, de l'architecture frontend/backend, de la création d'une API, des algorithmes étudiés en cours et des bonnes pratiques de développement collaboratif.

La priorité est de produire une application fiable et maintenable, avec une architecture adaptée aux besoins réels, sans complexité superflue.
