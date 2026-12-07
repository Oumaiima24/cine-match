# CinéMatch

CinéMatch est une application mobile et web de découverte de films, réalisée
en équipe dans le cadre du mini-projet de développement mobile. Elle permet
d’explorer un catalogue, de créer des playlists et de trouver des utilisateurs
qui ont des goûts cinéma similaires.

## Fonctionnalités

- **Compte et profil** — inscription, connexion et modification du profil,
  avec une photo prise depuis la caméra ou choisie dans la galerie.
- **Catalogue** — carrousel des films à l’affiche, recherche, filtres par genre
  et fiches détaillées.
- **Favoris et playlists** — sauvegarde des films favoris et création de
  playlists personnalisées.
- **Matching** — comparaison des favoris entre utilisateurs actifs.
- **Administration** — ajout, modification et suppression de films,
  ainsi que désactivation d’un compte utilisateur.

## Technologies

Ionic, Angular, TypeScript, Capacitor, Firebase Authentication et Cloud Firestore.

## Lancer le projet

Le projet se lance depuis la branche principale `main`. La branche `integration-local` conserve la version intégrée.
Le lancement a été testé avec Node.js 24.

```bash
git clone https://github.com/Oumaiima24/cine-match.git
cd cine-match
npm ci
npm start
```

Ouvrir [le catalogue](http://localhost:4200/films) dans le navigateur.
Laisser le terminal ouvert pendant l’utilisation.

## Calcul du matching

Le score combine quatre critères.

| Critère | Poids |
| --- | ---: |
| Films favoris en commun | 40 % |
| Genres en commun | 30 % |
| Acteurs en commun | 20 % |
| Proximité des années de sortie | 10 % |

Seuls les profils dont le score dépasse **75 %** sont affichés.
Le calcul utilise **Mes favoris**.

## Scénario de démonstration

1. Se connecter avec deux comptes utilisateur distincts et ajouter
   **Interstellar** et **Dune** aux favoris des deux comptes.
2. Ouvrir **Matching** et vérifier que l’autre compte apparaît.
3. Créer une playlist et y ajouter un film avec le bouton **+** du catalogue.
4. Avec un compte admin, ajouter un film de test, modifier sa fiche,
   puis le supprimer.

## Répartition du travail

| Membre | Partie principale |
| --- | --- |
| Fatma Hmissi | Authentification, inscription et profil |
| Oumaima Ben Ammar | Catalogue, carrousel et administration |
| Rihab Ben Maiz | Favoris, playlists et matching |
