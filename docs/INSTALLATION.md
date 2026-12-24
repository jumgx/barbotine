# Mise en ligne

Trois morceaux : le site (GitHub Pages), la base (Firebase), le serveur de notifications (Cloudflare). **Dans cet ordre** lors d'une mise à jour qui touche aux trois.

## 1. Le site

GitHub Pages publie la branche `main`. Fusionner une pull request suffit : le site est à jour quelques minutes plus tard, et chaque appareil propose de recharger.

Avant de fusionner : `npm run build` et les tests (voir le [README](../README.md)).

## 2. La base Firebase

### Publier les règles

1. Ouvrir la [console Firebase](https://console.firebase.google.com/project/barbotine/firestore/rules), projet `barbotine`, **Firestore Database**, onglet **Règles**.
2. Remplacer tout le texte par le contenu de [`firestore.rules`](../firestore.rules).
3. Cliquer sur **Publier**.

En cas de problème, l'historique affiché à côté de l'éditeur permet de revenir aux règles précédentes.

La première fois que ces règles sont publiées, chaque personne retape son mot de passe une fois par appareil. Les comptes Google se reconnectent seuls. Les anciens codes à 4 chiffres sont remplacés par un mot de passe de 6 caractères ou plus. Parties, statistiques et badges ne bougent pas.

### Réglages de l'authentification

Dans **Authentication** : activer les fournisseurs **Anonyme** (obligatoire) et **Google** (facultatif, le bouton n'apparaît que s'il est activé). Dans **Paramètres > Domaines autorisés**, ajouter `jumgx.github.io`.

### Mot de passe oublié

Il n'y a pas d'adresse e-mail dans le jeu, donc pas de réinitialisation automatique. Dans la console, onglet **Données**, à faire quand la personne est prête à se connecter juste après :

1. supprimer le document `secrets/{pseudo}` ;
2. dans `pseudos/{pseudo}`, supprimer les champs `s` et `pin` s'ils existent (garder `name`).

Le prochain mot de passe tapé pour ce pseudo devient le sien. Ses parties et statistiques sont conservées.

## 3. Le serveur de notifications

### Le compte de service (une seule fois)

Le Worker a besoin d'un accès à la base.

1. Dans Firebase : **Paramètres du projet > Comptes de service > Générer une nouvelle clé privée**. Un fichier `.json` est téléchargé.
2. Dans Cloudflare : Worker `barbotine-push` > **Settings > Variables and Secrets > Add**. Type **Secret**, nom `FIREBASE_SERVICE_ACCOUNT`, valeur : tout le contenu du fichier.
3. Supprimer le fichier de l'ordinateur.

**Cette clé donne accès à toute la base.** Ne jamais la mettre dans le dépôt, dans une conversation ou dans un e-mail. Si elle a pu être vue, la supprimer dans Google Cloud (**IAM > Comptes de service > Clés**) et en créer une autre.

### Les autres variables

| Nom | Type | Contenu |
|---|---|---|
| `VAPID_PRIVATE_JWK` | Secret | clé privée des notifications, au format JWK |
| `VAPID_PUBLIC` | Text | clé publique, la même que dans `js/config.js` |

Changer ces deux clés oblige chaque personne à réactiver ses notifications.

### Le code et l'heure

1. Worker > **Edit code** : remplacer tout le texte par [`push-worker.js`](../push-worker.js), puis **Deploy**.
2. **Settings > Triggers > Cron Triggers** : ajouter `0 * * * *` (toutes les heures), pour les relances et le forfait.
3. Ouvrir l'adresse du Worker : elle doit répondre « en service », sans mention d'un secret manquant.

Sans tâche horaire, les relances et le forfait se font seulement quand quelqu'un ouvre l'appli.

## Recompiler Firebase

Seulement si `fb-src.js` ou la version de Firebase change : `npm run firebase`, puis `npm run build`.
