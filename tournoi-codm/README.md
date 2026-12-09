# Gewgui : tournois Battle Royale Call of Duty: Mobile

- `index.html` : landing page (présentation, fonctionnement, fonctionnalités, rôles, prochain tournoi, FAQ), avec les visuels de personnages fournis (détourés, dans `img/`).
- `app.html` : prototype cliquable de la plateforme (un seul fichier, aucune installation).
Design « Billet de match » (maquettes dans `maquettes/`) : fond blanc, noir, accent jaune. Grands titres et logo en Hitmarker Condensed Black (fichier fourni, sous-ensemble latin embarqué en woff2), sous-titres en Geist, textes en Inter. Favicon SVG : « G » noir sur carré arrondi jaune en dégradé.

En ligne : https://gewgui.vercel.app (landing) et https://gewgui.vercel.app/app.html (application)

> Prototype : pas encore de serveur. Comptes et données sont des exemples enregistrés dans le navigateur (localStorage).

Comptes de démonstration (page Connexion, mot de passe `demo`) : `NRD Onyx` (joueur), `PWV Kaizen` (chef de clan), `Orga Gewgui` (organisateur).

## Format

- Battle Royale en squad : 25 équipes de 4 joueurs titulaires (100 joueurs par lobby), plus 4 remplaçants optionnels par équipe.
- Plusieurs parties par tournoi. Le classement additionne les points de placement et les points de kills de chaque partie.
- Barème libre : l'organisateur fixe les points du Top 1, Top 2, Top 3… et les points par kill, tournoi par tournoi.
- Égalité : plus de points de placement, puis plus de kills, puis meilleure place.

## Rôles

Le rôle vient du compte, choisi à la création (Joueur ou Chef de clan). Les comptes organisateurs sont créés par l'administration.

| Rôle | Dock | Ce qu'il peut faire |
|---|---|---|
| Visiteur | Tournois · Connexion | Voir les tournois, lives et résultats publiés |
| Joueur | Tournois · Profil | Idem + retrouver les tournois où il est inscrit (via son UID) |
| Chef de clan | Tournois · Mon clan · Profil | Inscrire son squad (4 titulaires + jusqu'à 4 remplaçants) et suivre la validation |
| Organisateur | Tournois · Gestion · Profil | Créer un tournoi et son barème, valider les squads, publier la liste, saisir les parties, choisir le MVP, gérer les lives et publier les résultats |

## Interface (glassmorphism clair)

- Glassmorphism clair : cartes en verre blanc dépoli (flou d'arrière-plan, bordure blanche, ombre douce) sur un fond clair à halos jaune-orangé, accent unique en dégradé jaune vers orangé. Même style sur l'application et la landing page.
- Accueil : recherche, filtre LIVE, sélecteur de dates, carte vedette (tournoi en direct ou prochain tournoi), lignes de tournois avec favoris.
- Page tournoi : onglets Carte (en direct), Équipes, Classement, Live, Règles.
- Carte de la zone : squads en vie et éliminés, alimentée par le suivi en direct de l'organisateur (chaque élimination remplit la place du squad dans la saisie de la partie).
- Nouveaux onglets : Classement de saison (cumul des tournois terminés) et Lives (directs et rediffusions).
- Navigation : barre flottante à 5 onglets sur mobile, barre en haut sur PC.

## Animations de la landing

- Three.js (`vendor/three.min.js`, r149, MIT) : scène 3D dans le haut de page, avec un anneau de zone doré qui se resserre, des éclats de verre ambrés qui flottent et de la poussière dorée. La scène suit la souris, ne tourne que quand le haut de page est visible et reste figée si l'utilisateur a demandé moins d'animations.
- Motion (`vendor/motion.min.js`, 11.11.17, MIT, version JavaScript de Framer Motion) : titre qui apparaît mot par mot, personnages et cartes flottantes en entrée décalée, compteurs, barre de progression du défilement, parallaxe, sections qui apparaissent au défilement, cartes inclinables et boutons aimantés au survol (ressorts).
- Section « Aperçu » : la vraie application chargée dans un téléphone, utilisable directement depuis la landing.

## Versions PC et mobile

- Mobile : colonne unique, dock noir flottant en bas.
- PC (écran de 960 px et plus) : barre de navigation en haut, billets sur 2 colonnes, page tournoi en 2 colonnes (contenu à gauche, billet + inscription + code du salon à droite, collant au défilement).

## Fonctions ajoutées

- Code du salon : l'organisateur saisit l'ID et le mot de passe dans Publication. Seuls les squads validés (et les organisateurs) le voient, avec un bouton pour le copier.
- Compte à rebours avant le début sur les tournois à venir.
- Bouton « Copier le classement » sur la page résultats : texte prêt à coller dans WhatsApp ou Discord (top 10 + MVP).

## Contrôles automatiques

- Inscription : 4 titulaires obligatoires, UID de 6 à 20 chiffres, pas d'UID en double dans l'équipe ni déjà inscrit dans une autre équipe du tournoi.
- Validation : alerte si un UID apparaît dans deux équipes, blocage au-delà de 25 équipes.
- Saisie d'une partie : places de 1 à N, deux équipes ne peuvent pas avoir la même place.

## Prochaine étape

Brancher une vraie base de données (Supabase) pour les comptes, les rôles et les données partagées entre tous les joueurs.
