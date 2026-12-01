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
