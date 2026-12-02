# DeVinci Recruit — frontend

Interface web de DeVinci Recruit, la plateforme de recrutement des associations étudiantes
du Pôle Léonard de Vinci. Application React 19 (JavaScript) construite avec Vite, qui consomme
l'API Express du dossier [`../backend`](../backend).

## Démarrage

Prérequis : Node.js 20+ et le backend lancé sur `http://localhost:3000`.

```sh
cp .env.example .env   # une seule fois
npm install
npm run dev            # http://localhost:5173
```

| Script            | Rôle                                          |
| ----------------- | --------------------------------------------- |
| `npm run dev`     | serveur de développement avec rechargement    |
| `npm run build`   | build de production dans `dist/`              |
| `npm run preview` | sert le build de production localement        |
| `npm run lint`    | analyse statique avec Oxlint                  |
| `npm test`        | tests unitaires et de composants (Vitest)     |

### Variables d'environnement

| Variable                | Défaut                  | Rôle                                                         |
| ----------------------- | ----------------------- | ------------------------------------------------------------ |
| `VITE_API_URL`          | `/api`                  | URL de base de l'API appelée par le navigateur               |
| `VITE_API_PROXY_TARGET` | `http://localhost:3000` | adresse du backend vers laquelle Vite relaie `/api` en dev    |

Le backend n'active pas CORS : en développement, toutes les requêtes passent par le proxy de Vite.

## Comptes et connexion

Une seule page de connexion, `/connexion` (email + mot de passe), pour tous les rôles :

- **Étudiant** : crée son compte sur `/inscription` avec son email de l'école (`@edu.devinci.fr`) ;
- **Association** : la présidence inscrit l'association sur `/inscription/association`, puis crée les
  comptes des membres du bureau sur `/asso/bureau` (mot de passe provisoire à transmettre) ;
- **Administration** : compte créé par `npm run seed:accounts` dans `backend/`.

Le backend renvoie un jeton JWT (valable 8 h), gardé dans le `localStorage` (clé `dvr-auth`) et envoyé
dans l'en-tête `Authorization` par `apiFetch`. La session se ferme à l'expiration du jeton ou dès que
l'API le refuse ; chacun peut changer son mot de passe sur `/compte`.

Les comptes de démonstration (mot de passe `DeVinci2026!`) sont décrits dans le README à la racine.

## Pages

| Route                                    | Accès       | Contenu                                                       |
| ---------------------------------------- | ----------- | ------------------------------------------------------------- |
| `/`                                      | public      | accueil, choix du profil de démo                              |
| `/associations`, `/associations/:id`     | public      | catalogue et fiche d'une association avec ses campagnes       |
| `/connexion`                             | public      | connexion (tous les rôles)                                    |
| `/inscription`                           | public      | création d'un compte étudiant (email de l'école)              |
| `/inscription/association`               | public      | inscription d'une association et de sa présidence             |
| `/compte`                                | connecté    | changement de mot de passe                                    |
| `/etudiant`                              | étudiant    | tableau de bord : entretiens, candidatures, campagnes ouvertes |
| `/candidater/:formId`                    | étudiant    | envoi d'une candidature (avec réponses aux questions)         |
| `/etudiant/candidatures`                 | étudiant    | suivi et modification de ses candidatures                     |
| `/etudiant/entretiens`                   | étudiant    | réserver, changer ou annuler un créneau                       |
| `/etudiant/profil`                       | étudiant    | informations personnelles                                     |
| `/asso`                                  | association | tableau de bord                                               |
| `/asso/candidatures`, `/asso/candidatures/:id` | association | liste filtrable, invitation en entretien, décision     |
| `/asso/entretiens`                       | association | publication et gestion des créneaux (salles libres)           |
| `/asso/formulaires`                      | association | formulaires de candidature, éditeur et modèles de questions   |
| `/asso/profil`                           | association | fiche affichée dans le catalogue                              |
| `/asso/bureau`                           | association | comptes du bureau (ajout et retrait par la présidence)        |
| `/admin/associations`                    | admin       | créer, modifier, supprimer une association ; nommer sa présidence |
| `/admin/etudiants`                       | admin       | consulter et supprimer les profils étudiants                  |

## Architecture

```
src/
  api/          client.js (apiFetch + ApiError) et endpoints.js (une fonction par endpoint)
  features/     logique par ressource : hooks TanStack Query, statuts, composants métier
  components/ui kit générique : Button, Fields, Badge, Card, PageHeader, States, ConfirmButton
  layouts/      AppLayout (en-tête, navigation, pied de page)
  pages/        une page par route ; routes/AppRoutes.jsx déclare les routes
  lib/          validation (mêmes règles que le backend), messages d'erreur, formatage
  styles/       index.css : tokens Tailwind v4 (couleurs, polices)
  test/         préparation des tests (setup.js) et rendu avec les fournisseurs (render.jsx)
```

Les tests sont placés à côté du code testé (`*.test.js` / `*.test.jsx`).

- **Données serveur** : uniquement via TanStack Query ; chaque requête est affichée avec
  `<QueryState>` (chargement, erreur avec « Réessayer », état vide).
- **Formulaires** : contrôlés, validés avant envoi avec `lib/validation.js`, erreurs reliées
  aux champs ; les erreurs de l'API sont traduites en français par `lib/errors.js`.
- **Modèles de formulaires** : définis dans `features/forms/templates.js`, car le backend
  n'expose pas encore de route `/api/templates`.
- **Style** : Tailwind CSS v4, direction « carnet de recrutement » (papier `#FAF8F5`, encre
  `#1A1A1F`, rouge carmin `#B3261E`, titres en Fraunces, texte en Inter).

## Accessibilité

- libellé sur chaque champ, messages d'erreur reliés par `aria-describedby` ;
- lien « Aller au contenu », focus clavier visible ;
- à chaque changement de page : titre de l'onglet mis à jour, retour en haut et focus sur le contenu ;
- confirmations avec l'élément `<dialog>` natif ;
- contrastes WCAG AA, animations coupées si `prefers-reduced-motion` est activé ;
- navigation sur deux lignes sur petit écran.
