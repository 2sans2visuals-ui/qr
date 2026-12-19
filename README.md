# QR Famille

Transforme un lien en QR code direct : le lien est inscrit dans l'image, donc rien n'expire et aucun service n'est nécessaire.
Tout est calculé sur l'appareil ; aucun lien n'est envoyé.

- Essayer sur l'ordinateur : `node tests/serveur.js`, puis http://localhost:4173/qr/
- Tester : `npm install`, puis `npm test` (Google Chrome nécessaire ; variable `CHROME` pour un autre chemin)
- Modifier le site : augmenter `VERSION` dans `sw.js`, sinon les appareils gardent l'ancienne version

Génération des QR : [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) de Kazuhiko Arase, licence MIT.
