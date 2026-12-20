# Visuel landais — vérification (reprise Claude, décembre 2026)

## Changements
- Vue rue : un décor entier (maison, arbre, repère) situé devant la voiture et qui la recouvre à l'écran s'estompe par tramage (jusqu'à 72 %). Les décors très proches de la caméra ont une marge élargie. Voiture, PNJ, routes et sol ne s'estompent jamais. Fichier : public/map-live.mjs (attribut aAnchor, uniformes uCarDepth, uFade, uCarScreen).
- Toits : débord de 1,15 au-dessus des façades et 0,75 sur les pignons, avec planche de rive. Fichier : public/map-3d.mjs (house).
- Maisons landaises : une maison sur trois au bourg, au lac et à Parentis a des colombages en façade et sur les pignons, ainsi que des volets rouge sombre ou verts. À la plage, une villa sur trois a un lambrequin de bois sous le toit.
- Pins maritimes : fût roux et penché, cime aplatie en parasol, touffe de fougères ou d'ajoncs (fleurs jaunes hors hiver) au pied des pins, visible seulement de près.
- Sous-bois : aiguilles rousses, sable et fougères peints une seule fois dans la texture du sol 3D (drawForestFloor).

## Invariants
- Aucun appel supplémentaire à mapRandom : les positions des maisons, des pins, des clients et des restaurants sont inchangées.
- Gains, délais, vitesses, trajets et sauvegardes ne sont pas modifiés.
- npm test (4 séries) et npm run build réussis.

## Mesures (rendu logiciel SwiftShader, 800×450, à titre indicatif)
- Triangles de décor : 160 407 → 171 883 (+7 %).
- Tampon de sommets : 64 → 80 octets par sommet (environ +10 Mo de mémoire graphique).
- Vue rue : environ +10 à 20 % de temps par image sur rendu logiciel. Le shader contenait déjà un discard, donc l'early-Z n'était déjà pas garanti.

## À vérifier sur appareil réel
- Fluidité sur un téléphone d'entrée de gamme en mode Automatique et en mode Fluidité.
- Aspect du tramage sur écran à forte densité de pixels.
- Rendu de secours sans WebGL : il utilise les nouvelles maisons et les nouveaux pins, mais pas le fondu.
