# Générateur de QR codes familial : conception

Statut : validé le 2026-12-19

## Intention
Un outil simple, beau et rapide pour transformer un lien en QR code qui n'expire jamais, partageable avec la famille.

## Décidé par l'utilisateur
- QR direct : le lien est inscrit dans le QR, sans redirection ni service tiers.
- Utilisable par la famille, sur téléphone et ordinateur.
- Aucune personnalisation du QR.
- Interface inspirée du Liquid Glass d'Apple.
- Chargement facile et rapide.
- Approche A : page web partagée par un lien.

## Approches envisagées
- A. Page web statique hébergée gratuitement (choisie) : marche partout, installable, mise à jour pour tous ; demande un compte d'hébergement.
- B. Fichier HTML envoyé : aucun hébergement, mais mauvaise ouverture sur téléphone et mises à jour manuelles.
- C. Page publiée depuis Claude : rapide, mais dépend du compte Claude, avec des limites possibles au téléchargement et à l'installation.

## Comportement (propositions)
- Un seul écran, en français. Le QR se dessine pendant la saisie.
- `https://` est ajouté s'il manque ; seuls les liens http et https sont acceptés. Un lien invalide affiche un message court, sans QR.
- Lien trop long pour un QR : message clair.
- Boutons : Partager (menu natif du téléphone, sinon copie de l'image), PNG, SVG.
- QR noir sur blanc opaque, marge réglementaire de 4 modules, correction d'erreur M. PNG d'environ 2000 px, à échelle entière pour rester net.
- Récents : 12 derniers QR, enregistrés seulement sur l'appareil, supprimables. Un QR y entre quand il est partagé ou téléchargé.

## Interface (propositions)
- Panneaux translucides, flou, reflets de bord, coins très arrondis, animations souples sur fond coloré doux.
- Clair ou sombre selon l'appareil. Police système.
- Respect des réglages « réduire les animations » et « réduire la transparence ».
- Le QR reste toujours sur une carte blanche opaque pour être scannable.

## Technique (propositions)
- HTML, CSS et JavaScript sans framework ; bibliothèque QR libre incluse dans le projet.
- Aucune requête externe, aucun suivi. Objectif : moins de 100 Ko au total.
- Installable sur l'écran d'accueil et utilisable hors connexion.
- Hébergement : GitHub Pages (compte existant de l'utilisateur), dépôt public, adresse du type pseudo.github.io/qr. Création du dépôt et mise en ligne seulement avec son accord.

## Hors périmètre
Lien modifiable après impression, statistiques, comptes, couleurs, logo, historique partagé.

## Limites connues
- Un QR cesse d'être utile si la page visée disparaît ou change d'adresse.
- Safari peut effacer les Récents après une période sans visite si la page n'est pas sur l'écran d'accueil. Les QR enregistrés ne sont pas touchés.

## Vérification
- Relire automatiquement les PNG et SVG générés et comparer au lien d'origine : liens courts, longs, avec accents et paramètres.
- Contrôler l'affichage en formats téléphone et ordinateur, en clair et en sombre, et le fonctionnement hors connexion.
- Mesurer le poids total.
- Scan réel avec un iPhone et un Android par l'utilisateur.
