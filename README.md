# Barbotine

Jeu de lettres à deux, au tour par tour, en français.

- Le dictionnaire `mots.txt` est tiré du dictionnaire orthographique français de Grammalecte (Olivier R., v7.5, paquet npm `dictionary-fr` 3.0.0), sous licence MPL 2.0 (voir `LICENCE-dictionnaire.txt`). Règles appliquées : pas de noms propres, sigles, abréviations, unités ni symboles chimiques ; mots de 2 lettres = liste publiée par la Fédération française de Scrabble pour l'ODS 9 ; petits mots à lettres chères de cette même liste ajoutés. Toutes les formes ont été générées, les accents retirés, puis la liste a été compressée par préfixes communs.
- Le dictionnaire anglais `mots-en.txt` est tiré du dictionnaire Hunspell en_US dérivé de SCOWL (Kevin Atkinson et contributeurs, paquet npm `dictionary-en` 4.0.0, licence « MIT AND BSD » ; voir `LICENCE-dictionnaire-anglais.txt`). Toutes les formes ont été générées, seuls les mots en minuscules de 2 à 15 lettres a-z ont été gardés (ce qui écarte les noms propres), puis la liste a été compressée par préfixes communs.
- `fb.js` contient le SDK Firebase JS 13.5.0 (licence Apache 2.0), compilé avec esbuild depuis `fb-src.js`.
- `config.js` contient la configuration Firebase du projet. Elle est publique par nature : l'accès est contrôlé par `firestore.rules`.
- `themes.js` et `themes.css` contiennent les thèmes université, chat, foot et basket (choix personnel, bouton « Mon thème »). L'université est le thème par défaut. La poterie, thème d'origine, reste dans `index.html`. Le choix est gardé sur l'appareil et avec les badges du pseudo (`badges/{pseudo}`, champs `theme` et `themeT`).
- Connexion : pseudo + mot de passe (PBKDF2 salé, seul le haché est enregistré dans `pseudos/`), ou compte Google (`pseudos/{pseudo}.google` = identifiant Firebase, sans nom ni e-mail). Le bouton Google n'apparaît que si le fournisseur Google est activé dans Firebase et si l'adresse du site est dans les domaines autorisés.
