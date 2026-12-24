# Sécurité et données

## Ce qui est gardé

- Le pseudo, un haché du mot de passe, les parties, les messages, les statistiques, les badges et le thème.
- Pour un compte Google : seulement l'identifiant Firebase, sans nom ni e-mail dans la base du jeu. Firebase Authentication garde de son côté les informations du compte Google.
- Si les notifications sont activées : l'adresse technique de l'appareil.

Aucun outil de mesure d'audience ni de publicité. Le site charge ses polices depuis Google Fonts, et les définitions s'ouvrent sur le Wiktionnaire. Parties et messages inactifs depuis 30 jours sont effacés. Statistiques et badges sont gardés.

## Comment c'est protégé

- **Mot de passe** : 6 caractères au moins, transformé sur l'appareil (PBKDF2, 600 000 tours, sel propre à chaque pseudo). Seul un haché est enregistré, dans une collection que personne ne peut lire.
- **Accès aux données** : `firestore.rules` rattache chaque appareil à un pseudo, contre la preuve du mot de passe ou le compte Google relié. Chacun ne voit que ses parties et ses messages, et joue seulement à son tour. Les statistiques ne peuvent être ni supprimées, ni différentes de la partie.
- **Affichage** : tout ce qui vient de la base est vérifié (`js/clean.js`), et les textes sont échappés. Une politique de sécurité (CSP) n'autorise que les scripts du site et la connexion Google.
- **Notifications** : le Worker vérifie le compte, puis que ce compte joue la partie concernée. Les clés sont des secrets Cloudflare, absents du dépôt.

La clé `apiKey` de `js/config.js` est publique par nature : elle désigne le projet Firebase et ne donne aucun droit.

## Limites connues

- Barbotine est fait pour jouer entre proches. Les calculs se font sur les appareils, sans arbitre sur un serveur : le jeu ne convient pas à des tournois ou à des parties avec un enjeu.
- Changer de mot de passe ne déconnecte pas les appareils déjà connectés.
- Sans e-mail, un mot de passe oublié se réinitialise à la main ([marche à suivre](INSTALLATION.md#mot-de-passe-oublié)).

## Signaler un problème

Merci de ne pas décrire une faille dans une issue publique. L'onglet **Security** du dépôt permet d'envoyer un signalement privé quand cette option est activée.

## En modifiant le code

- Texte venu de la base ou d'une personne : `textContent`, ou `esc()` avant tout `innerHTML`.
- Nouveau champ dans la base : l'ajouter à `js/clean.js`, à `firestore.rules` et à `tests/rules/`.
- Nouveau service externe : l'ajouter à la CSP de `index.html`.
- Aucune clé privée dans le dépôt.
