# QR Famille Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** page web statique qui transforme un lien en QR direct, partageable en famille.
**Architecture:** logique pure en modules ES testés sous Node (`lib/`), une couche d'interface (`app.js`, `style.css`), un service worker pour le hors connexion. Aucun build.
**Tech Stack:** HTML/CSS/JS, qrcode-generator (MIT, copié dans `vendor/`). Tests : node:test, jsqr, puppeteer-core avec Chrome installé.
**Spec:** `docs/2026-12-19-qr-famille-design.md`

## Global Constraints
- Moins de 100 Ko au total servi ; aucune requête externe ; interface en français.
- Chemins relatifs partout (le site vit sous `/qr/`).
- QR noir sur blanc opaque, marge 4 modules, correction M, PNG d'environ 2000 px à échelle entière.
- 12 Récents, sur l'appareil seulement, ajoutés au partage ou au téléchargement.
- Aucune mise en ligne sans accord de l'utilisateur.

## Review Focus
1. Espaces ou retours à la ligne autour du lien collé : retirés (tâche 1).
2. Texte qui n'est pas un lien (`bonjour`, `javascript:…`, `mailto:`) : refusé (tâche 1).
3. Stockage indisponible ou corrompu (navigation privée) : l'outil marche, Récents vide (tâche 2).
4. Lien trop long : message, pas de plantage (tâche 1).
5. Partage annulé par l'utilisateur : aucune erreur affichée, rien dans Récents (tâche 3).

### Task 1: Lien et QR
Files: `lib/lien.js`, `lib/qr.js`, `vendor/qrcode.mjs`, `tests/qr.test.js`
Produces: `normaliserLien(texte) -> string|null` ; `creerQr(lien) -> {taille, estNoir(l,c)}|null` (null si trop long) ; `versSvg(qr) -> string` ; `echellePng(qr, cible=2000) -> entier` ; `nomFichier(lien) -> string` sans extension.
- [ ] Tests : ajout de https, espaces, refus, accents, 3000 caractères -> null, SVG relu par jsqr égal au lien
- [ ] Échec constaté, implémentation, succès, commit

### Task 2: Récents
Files: `lib/recents.js`, `tests/recents.test.js`
Produces: `lire(stock) -> string[]`, `ajouter(stock, lien) -> string[]`, `retirer(stock, lien) -> string[]`
- [ ] Tests : plus récent d'abord, sans doublon, 12 maximum, stockage corrompu ou qui lève une erreur
- [ ] Échec constaté, implémentation, succès, commit

### Task 3: Interface, installation et hors connexion
Files: `index.html`, `style.css`, `app.js`, `sw.js`, `manifest.webmanifest`, `icons/`, `tests/page.test.js`
Consumes: tâches 1 et 2.
- [ ] Test dans Chrome : saisie -> QR affiché relu par jsqr ; lien invalide -> message ; PNG et SVG téléchargés relus ; Récents ; partage annulé ; hors connexion ; aucune requête externe ; poids < 100 Ko ; pas de débordement à 360 px
- [ ] Implémentation, succès, captures téléphone/ordinateur clair/sombre examinées, commit

### Task 4: Revue et livraison
- [ ] Relecture du code, README court, accord de l'utilisateur pour la mise en ligne
