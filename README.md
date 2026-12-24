# Barbotine

Jeu de lettres à deux, au tour par tour, en français et en anglais. Il se joue dans le navigateur, sur téléphone ou ordinateur, et s'installe comme une appli : **https://jumgx.github.io/barbotine/**

- Plusieurs parties en même temps, chacun joue quand il veut. Invitation par lien, ou partie contre un bot (3 niveaux).
- Dictionnaire strict avec possibilité de contester, discussion, réactions, statistiques, badges, défi du jour.
- 9 thèmes au choix de chaque personne : université (par défaut), poterie, chat, foot, basket, potager, nature, ski, Noël.
- Fonctionne hors ligne pour ouvrir l'appli, avec des notifications quand c'est ton tour.
- Aucune publicité, aucun traceur.

## Documentation

| Document | Pour |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | comprendre le code : fichiers, base de données, déroulé d'un coup |
| [docs/INSTALLATION.md](docs/INSTALLATION.md) | mettre en ligne : site, règles Firebase, serveur de notifications |
| [docs/SECURITE.md](docs/SECURITE.md) | savoir quelles données sont gardées, comment elles sont protégées, et les limites |
| [CLAUDE.md](CLAUDE.md) | les règles à suivre pour modifier le jeu |

## En bref

Le site est fait de fichiers statiques, sans framework ni étape de compilation : ouvrir `index.html` et `js/` suffit pour lire le code. Il utilise Firebase (Firestore et l'authentification) pour les parties, et un petit serveur Cloudflare Worker pour les notifications.

```
index.html          la page (structure seulement)
css/                app.css (mise en page), themes.css (couleurs des thèmes)
js/                 le jeu, un fichier par sujet
mots.txt            dictionnaire français        mots-en.txt  dictionnaire anglais
sw.js               ouverture hors ligne et mises à jour
firestore.rules     règles d'accès à la base, à coller dans Firebase
push-worker.js      serveur de notifications, à coller dans Cloudflare
fb-src.js, tools/   de quoi recompiler js/fb.js et calculer la version
tests/              tests automatiques
```

## Lancer et tester

```sh
python3 -m http.server          # puis http://localhost:8000 (utilise la vraie base)

npm install                     # une seule fois, pour les tests (Node 22 ou plus, Java 21 ou plus)
npm test                        # règles du jeu, bot, dictionnaire, serveur de notifications
npm run test:rules              # règles Firestore, sur un émulateur local
npm run test:e2e                # parties complètes dans un navigateur, sur un émulateur local
```

Les tests n'utilisent jamais la vraie base. `test:e2e` demande un navigateur Playwright (`npx playwright install chromium`).

Avant chaque mise en ligne : `npm run build`, qui met à jour la version dans `sw.js`. Un test échoue si on l'oublie.

## Licences des éléments tiers

- **`mots.txt`** : tiré du dictionnaire orthographique français de Grammalecte (Olivier R., v7.5, paquet npm `dictionary-fr` 3.0.0), licence MPL 2.0 (`LICENCE-dictionnaire.txt`). Règles appliquées : pas de noms propres, sigles, abréviations, unités ni symboles chimiques ; mots de 2 lettres = liste publiée par la Fédération française de Scrabble pour l'ODS 9 ; petits mots à lettres chères de cette même liste ajoutés. Toutes les formes ont été générées, les accents retirés, puis la liste a été compressée par préfixes communs.
- **`mots-en.txt`** : tiré du dictionnaire Hunspell en_US dérivé de SCOWL (Kevin Atkinson et contributeurs, paquet npm `dictionary-en` 4.0.0), licence « MIT AND BSD » (`LICENCE-dictionnaire-anglais.txt`). Seuls les mots en minuscules de 2 à 15 lettres a-z ont été gardés.
- **`js/fb.js`** : SDK Firebase JS 13.5.0, licence Apache 2.0, compilé avec esbuild depuis `fb-src.js`.
