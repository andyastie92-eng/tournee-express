# Parties automatiques (Playwright + Chrome, rendu logiciel)

Prérequis : `npm run dev` lancé (http://127.0.0.1:4173/), Python avec Playwright, Chrome.
Les chemins de sortie des captures sont à adapter en tête de chaque script.

- `tournee.py NOM LARGEUR HAUTEUR MOBILE(0/1)` : deux livraisons enchaînées, vérifie « Client suivant », la bulle Clients et les erreurs.
- `record-bilan.py MOBILE(0/1)` : impose un record de 200, joue une tournée, vérifie la bannière de record et les temps forts du bilan.
- `vues-3d.py '[[x,y,zoom,cap],...]' NOM` : rend des vues 3D fixes, ancienne et nouvelle version côte à côte (nécessite un petit serveur statique, voir le script).

Le rendu logiciel (SwiftShader) est lent : les images par seconde mesurées ici ne reflètent pas un téléphone réel.
