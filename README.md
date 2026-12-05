# Sika — version HTML, CSS et JavaScript

Application autonome de gestion financière en français et en FCFA.

## Utilisation hors ligne

1. Décompressez le dossier `sika-html`.
2. Ouvrez `index.html` dans votre navigateur.
3. Aucune installation, aucun serveur et aucune connexion ne sont nécessaires.

Les fichiers peuvent être copiés sur un PC, une clé USB ou un téléphone Android.
Sous Android, ouvrez `index.html` avec Chrome ou un gestionnaire de fichiers compatible.

## Données

Toutes les données restent dans le navigateur utilisé, sur l'appareil, via
`localStorage`. Elles sont isolées par compte et par espace financier.

Important :

- les données ne se synchronisent pas automatiquement entre deux appareils ;
- vider les données du navigateur supprime les données Sika ;
- exportez régulièrement une sauvegarde depuis **Réglages** ;
- la sauvegarde JSON peut être restaurée sur un autre appareil.

## Installation comme application

Si le dossier est servi en HTTP(S), la PWA peut être installée et fonctionne hors
ligne grâce au service worker. En ouverture directe par `file://`, l'application
reste utilisable, mais l'installation PWA dépend du navigateur.

## Sika IA

Les calculs du budget minimum, du déficit, de l'épargne recommandée et de la
répartition sont réalisés localement, sans connexion. Seule l'explication en
ligne de l'assistant nécessite Internet et une autorisation explicite.

## Fichiers

- `index.html` : structure de l'application ;
- `css/styles.css` : design responsive mobile et ordinateur ;
- `js/app.js` : comptes locaux, données, calculs et écrans ;
- `sw.js` : cache hors ligne pour l'installation PWA ;
- `manifest.webmanifest` : métadonnées PWA.