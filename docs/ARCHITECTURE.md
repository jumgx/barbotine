# Architecture

## Vue d'ensemble

```
 téléphone A ──┐                        ┌── téléphone B
   (le site)   ├──►  Firestore  ◄───────┤     (le site)
               │   parties, messages    │
               └──►  Worker Cloudflare ─┴──►  notification
```

Tout le jeu tourne dans le navigateur : pose des tuiles, calcul des points, dictionnaire, bot. Firestore garde les parties et prévient chaque appareil en direct. Le Worker ne sert qu'aux notifications quand l'appli est fermée, et aux relances.

## Les fichiers de `js/`

Ce sont des scripts classiques, chargés dans l'ordre de `index.html`. Ils partagent les mêmes variables : l'ordre compte, et deux fichiers ne peuvent pas déclarer le même nom.

| Fichier | Rôle |
|---|---|
| `config.js` | configuration publique : Firebase, adresse du Worker, clé publique des notifications |
| `fb.js` | SDK Firebase compilé depuis `fb-src.js`, exposé par `window.makeDb()` |
| `themes.js` | thèmes : couleurs, avatars, dessins et textes propres à chaque thème |
| `i18n.js` | langue de l'interface, fonctions `L(français, anglais)` et `TX(clé, texte)` |
| `core.js` | constantes (lettres, cases bonus), état partagé, petites fonctions communes |
| `clean.js` | nettoie tout ce qui vient de la base avant usage |
| `dict.js` | dictionnaires : chargement et recherche d'un mot |
| `engine.js` | règles du jeu : validité d'un coup, points, relances |
| `search.js` | meilleur coup possible sur un plateau |
| `bot.js` | choix du coup du bot selon son niveau |
| `sound.js` | sons (coupés par défaut) et vibrations |
| `router.js` | passage d'un écran à l'autre, `render()` |
| `access.js`, `login.js` | compte, session, écran de connexion |
| `db.js` | écoute de la base, enregistrement des parties et de l'historique |
| `home.js`, `new-game.js`, `daily.js` | accueil, nouvelle partie et invitations, défi du jour |
| `game.js`, `actions.js`, `drag.js` | écran de partie, boutons, déplacement des tuiles |
| `chat.js`, `push.js`, `pwa.js` | discussion, notifications, installation et mises à jour |
| `badges.js`, `celebrate.js`, `vase.js`, `summary.js` | badges, animations, objet et bilan de fin de partie |
| `my-theme.js` | choix du thème |
| `start.js` | démarrage : connexion à Firebase, puis premier affichage |

## La base Firestore

| Collection | Contenu | Qui y accède |
|---|---|---|
| `pseudos/{id}` | nom affiché, sel du mot de passe, compte Google relié | lecture par toute personne connectée |
| `secrets/{id}` | haché du mot de passe | personne ; seules les règles le consultent |
| `sessions/{compte}` | pseudo rattaché à ce compte Firebase | ce compte seulement |
| `games/{partie}` | plateau, tuiles, scores, coups joués | les deux personnes de la partie |
| `hist/{partie}` | résumé d'une partie finie, pour les statistiques, **jamais supprimé** | les deux personnes de la partie |
| `msgs/{message}` | messages et réactions | les deux personnes de la partie |
| `badges/{id}` | badges et thème, **jamais supprimés** | ce pseudo |
| `prep/{partie_id}` | coup préparé hors tour | ce pseudo |
| `push/{id}` | appareils à prévenir, 5 au plus | ce pseudo, et le Worker |
| `defi/{jour_id}` | mot joué au défi du jour | lecture par toutes les personnes connectées |

`{id}` est le pseudo en minuscules, encodé par `docId()`. `firestore.rules` refait ce calcul : les deux doivent rester identiques.

Les parties et les messages sans activité depuis 30 jours sont effacés par l'appli. Les statistiques et les badges restent.

### Une partie (`games`)

- `status` : `open` (invitation envoyée), `active`, `solo` (contre un bot), `over`, `void` (invitation annulée).
- `pk` et `p` : les deux pseudos (clé et nom affiché). `turn` : 0 ou 1.
- `board` : une chaîne de 225 caractères (15 × 15), ou 169 pour les plus anciennes parties (13 × 13).
- `racks`, `bag`, `scores`, `log` (coups joués), `pending` (mot contesté en attente), `lang` (langue de la partie).
- `updated` : date du dernier coup. Sert aux relances (24 h, 48 h) et au forfait (72 h).

## Déroulé d'un coup

1. Les tuiles posées sont dans `placed`. `engine.js` vérifie l'alignement, calcule les points et cherche les mots dans le dictionnaire.
2. La partie est relue dans la base juste avant l'enregistrement, pour ne pas écraser un changement fait entre-temps.
3. `firestore.rules` refuse l'écriture si ce n'est pas au tour de cette personne.
4. L'autre appareil reçoit la nouvelle version, `clean.js` la nettoie, `render()` l'affiche.
5. `push.js` demande au Worker de prévenir l'autre personne.

## Hors ligne et mises à jour

`sw.js` garde tous les fichiers du jeu sur l'appareil. L'appli s'ouvre donc sans attendre le réseau. Les dictionnaires sont gardés à la première utilisation, puis mis à jour en arrière-plan. Quand `VERSION` change, les nouveaux fichiers sont téléchargés tous ensemble, et une barre propose de recharger.

`npm run build` calcule `VERSION` à partir du contenu des fichiers : il n'y a pas de numéro à changer à la main.

## Code de transition

Le site sait fonctionner avec les règles Firestore précédentes comme avec les actuelles : la variable `strict` indique lesquelles sont en place. Une fois les nouvelles règles publiées, on peut supprimer `strict`, `signInOld()`, `notifyOld()`, `tests/e2e/transition.test.mjs` et `tests/e2e/old.rules`.
