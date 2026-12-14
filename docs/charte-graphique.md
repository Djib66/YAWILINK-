# Charte graphique Yawilink

## Identité

- **Nom** : Yawilink (toujours écrit avec un seul Y majuscule)
- **Signature** : *Le bon pro, tout près.*
- **Promesse** : trouver en 2 minutes un artisan vérifié près de chez soi à Conakry, et le contacter directement sur WhatsApp.
- **Ton** : simple, direct, chaleureux. On ne tutoie jamais le client, on vouvoie. Phrases courtes, pas de jargon.

## Couleurs (inspirées du drapeau guinéen)

| Rôle | Nom | Code | Usage |
|---|---|---|---|
| Principale | Vert Yawi | `#00875A` | Boutons principaux, liens, badges « vérifié » |
| Principale foncée | Vert Forêt | `#00573A` | Survol, titres sur fond clair, fonds sombres |
| Accent | Jaune Kola | `#F5B700` | Étoiles, mises en avant, éléments d'attention |
| Alerte | Rouge Piment | `#C8102E` | Erreurs, signalements, urgence |
| Texte | Encre | `#14171F` | Texte principal |
| Texte secondaire | Gris Latérite | `#5B6170` | Textes d'aide, légendes |
| Fond | Sable | `#F7F4EC` | Fond de l'application |
| Surface | Blanc | `#FFFFFF` | Cartes, champs |
| Bordure | Bordure | `#E4DFD2` | Contours des cartes et champs |

Règles :
- Le texte blanc ne se pose que sur le Vert Yawi, le Vert Forêt, l'Encre ou le Rouge Piment.
- Le Jaune Kola ne porte jamais de texte blanc : toujours de l'Encre dessus.
- Une seule couleur d'accent par écran en plus du vert.

## Typographie

- **Titres** : Plus Jakarta Sans, gras (700–800), interlettrage légèrement serré.
- **Texte** : Inter, normal (400) et semi-gras (600).
- Tailles mobiles : titre principal 32–40 px, titre de section 24–28 px, texte 15–16 px, légendes 13 px. Jamais en dessous de 12 px.

## Logo

- Le mot **yawi** en Encre (ou blanc sur fond sombre) suivi de **link** en Vert Yawi, avec un point en forme de repère de carte en Jaune Kola.
- Composant : `components/Logo.jsx`.
- Zone de protection : la hauteur du « y » tout autour.

## Formes et composants

- Coins arrondis : 12 px (champs, petits boutons), 16 px (cartes), 24 px (grands blocs).
- Boutons : hauteur 52 px minimum, zone tactile 44 px minimum.
- Icônes : traits de 1,8 px, bouts arrondis (`components/Icones.jsx`). Pas d'emoji dans l'interface.
- Ombres : très légères, uniquement sur les éléments flottants.

## Photos

- Vraies photos d'artisans guinéens au travail, lumière naturelle.
- Jamais de photos de banque d'images étrangères pour représenter les prestataires.

## Touche guinéenne

- Communes de Conakry citées par leur nom (Kaloum, Dixinn, Matam, Ratoma, Matoto).
- Repères locaux dans les adresses (« face à la station », « carrefour… »).
- Numéros au format `+224 6XX XX XX XX`, paiements futurs via Orange Money et MTN MoMo.
