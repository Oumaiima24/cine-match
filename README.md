# CinéMatch

```powershell
npm ci
npm start
```

Ouvre `http://localhost:4200/films` pour afficher le catalogue. L’application utilise la configuration Firebase déjà présente dans le projet.

## Films dans Firestore

La collection `movies` contient un document par film. L’identifiant du document, par exemple `dune`, sert à la route `/films/dune` et aux références des favoris.

| Champ | Type |
| --- | --- |
| `title`, `director`, `synopsis`, `poster` | Chaîne |
| `year`, `minutes` | Nombre |
| `genres`, `cast` | Tableau de chaînes |
| `backdrop` | URL de l’image de fond, facultative |
| `order` | Nombre, facultatif. Les films sans ordre apparaissent ensuite par titre. |

### Importer les huit films de départ

Depuis la racine du projet, avec Node.js 24 et une session Google Cloud autorisée à créer des documents Firestore dans le projet de l’équipe :

```powershell
gcloud auth application-default login
gcloud auth application-default print-access-token | node scripts/seed-movies.mjs cine-match-94149
```

Le script crée les documents manquants. Un film déjà présent garde ses données. Les pages du catalogue lisent la collection et les fiches lisent leur document par identifiant. Actualise le catalogue pour vérifier qu’un film ajouté à la collection apparaît et que sa fiche s’ouvre.

### Ajouter un film avec un compte administrateur

Depuis l’accueil, **Ajouter un film** ouvre le formulaire pour un compte actif dont le document `users/{uid}` contient `role: "admin"`. Le responsable Firebase attribue ce rôle dans la console Firestore. Un utilisateur peut modifier ses informations personnelles depuis l’application. Son rôle et son statut sont protégés par les règles.

Les règles sont dans `firestore.rules`. Avant de les publier depuis la console Firebase, compare-les aux règles déjà partagées avec l’équipe et intègre les autres collections si nécessaire. Une règle générale qui autorise l’écriture sur tous les documents doit être retirée de la collection `movies` et des profils `users`, car les autorisations qui se recoupent s’additionnent.

Pour tester, connecte-toi avec un compte administrateur actif. Enregistre un film et vérifie que sa fiche s’ouvre, puis retourne au catalogue. Avec un compte standard, le bouton est masqué et la route `/admin/films/nouveau` renvoie vers l’accueil.

### Désactiver un compte

Sur l’accueil d’un administrateur actif, ouvre **Gérer les utilisateurs**, sélectionne **Désactiver** puis confirme. L’application change uniquement `users/{uid}.active` à `false`. Un administrateur peut désactiver un autre compte. Son propre compte reste accessible pour éviter une désactivation accidentelle.

Un compte désactivé perd l’accès à son espace à la connexion ou dès que l’application reçoit son nouveau statut depuis Firestore. Le catalogue public reste accessible. Les profils, les photos et les favoris restent enregistrés. Le matching devra filtrer les comptes dont `active` vaut `false`.
