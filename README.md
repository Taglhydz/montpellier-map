# Montpellier Map

Application web progressive (PWA) pour garder une trace des lieux qu'on découvre à Montpellier et
dans ses environs : position sur une carte, adresse, catégorie, photos, visites datées avec note et
commentaire, et une liste d'endroits à visiter.

> 🚧 Projet en cours de développement. L'avancement détaillé est dans [SUIVI.md](SUIVI.md).

## Fonctionnalités prévues

- Carte interactive limitée à la Métropole de Montpellier et à Palavas-les-Flots
- Ajout d'un lieu par recherche d'adresse, par un point posé sur la carte, ou à sa position actuelle
- Catégories (resto, bar, parc, plage…) et filtres
- Plusieurs visites par lieu, avec date, note de 0,5 à 5 étoiles, commentaire et photos
- Statut « à visiter » / « visité »
- Un compte par utilisateur
- Installable sur iPhone et Android, sans passer par les stores

## Stack

- **SvelteKit** (Svelte 5) + TypeScript
- **SQLite** + Drizzle ORM
- **Leaflet** + OpenStreetMap, **Base Adresse Nationale** pour les adresses
- **sharp** pour le traitement des photos
- **Docker**, **GitHub Actions**, image publiée sur GHCR
- Hébergement auto-géré, accès privé via **Tailscale**

## Lancer le projet en local

*À venir (Phase 1).*

## Licence

[MIT](LICENSE)
