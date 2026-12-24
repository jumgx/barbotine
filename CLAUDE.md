# Règles pour modifier Barbotine

À lire d'abord : [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) et [docs/SECURITE.md](docs/SECURITE.md).

## Textes
- Toujours tutoyer, jamais « vous », même au pluriel.
- Chaque texte existe en français et en anglais : `L('français', 'English')`.
- Un texte lié à l'ambiance passe par `TX(clé, texte)` et doit avoir ses versions dans **tous** les thèmes de `js/themes.js`, dans les deux langues.

## Apparence
- Les mots du plateau doivent se lire en premier : tuiles claires et bien cernées, décor pâle.
- « À toi de jouer » reste vert dans tous les thèmes.
- Rester éloigné de l'apparence de Scrabble. Pas de marque, de club ni de personne réelle.
- Le thème est personnel : règles, points et cases bonus sont identiques pour tout le monde.

## Données
- Ne jamais supprimer `hist` ni `badges`. Les parties en cours doivent survivre à chaque mise à jour.
- Le dépôt est public : aucun nom de personne, aucun secret.

## Avant chaque pull request
1. `npm run firebase` si `fb-src.js` a changé, puis `npm run build` (met à jour `sw.js`).
2. `npm test`, et `npm run test:rules` et `npm run test:e2e` si la base, la connexion ou un écran a changé.
3. Si `firestore.rules` ou `push-worker.js` change, le dire dans la pull request : ces deux fichiers se collent à la main (voir [docs/INSTALLATION.md](docs/INSTALLATION.md)). Le site doit fonctionner avant et après.
