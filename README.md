# Barbotine

Jeu de lettres à deux, au tour par tour, en français.

- Le dictionnaire `mots.txt` est tiré du dictionnaire orthographique français de Grammalecte (Olivier R., v7.5, paquet npm `dictionary-fr` 3.0.0), sous licence MPL 2.0 (voir `LICENCE-dictionnaire.txt`). Toutes les formes ont été générées, les accents retirés, puis la liste a été compressée par préfixes communs.
- `fb.js` contient le SDK Firebase JS 13.5.0 (licence Apache 2.0), compilé avec esbuild.
- `config.js` contient la configuration Firebase du projet. Elle est publique par nature : l'accès est contrôlé par `firestore.rules`.
