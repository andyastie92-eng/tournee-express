# Graphismes — 5 décembre 2026

## Changements

- Façades, volets et toitures déclinés pour le bourg, la plage, le lac et Parentis. Jardins avec clôtures ajourées, allées, jardinières et pergolas soutenues.
- Pins à silhouettes et couleurs déterministes variées. Moins de faces dans les couronnes ; détails proches conservés.
- Asphalte continu jusqu’aux intersections, caniveaux, grilles et mobilier supplémentaire. Le réseau de routes et les destinations restent identiques.
- Sable plus naturel, herbes de dunes, sols de quartier et sous-bois nuancés. Eau WebGL aux ondulations moins régulières et reflets atténués.
- Matériaux de façade moins granuleux, éclairage et reflets harmonisés. Ombres supplémentaires désactivées en priorité Fluidité.
- Voiture à une échelle cohérente au zoom Quartier, finition cuivrée Premium, logo latéral légèrement agrandi, disques de frein et animation du coffre plus progressive.
- Caméra relevée progressivement face aux bâtiments. Champ vertical adapté aux écrans courts ; commandes de départ sur une ligne en paysage.
- Décor WebGL réparti en blocs pour limiter le dessin hors champ. Animation de l’eau au repos bornée à 12 Hz, suspendue avec une fenêtre cachée, un dialogue ou la préférence de réduction des mouvements.

## Vérifications

- `npm test` : sauvegardes, reprise des crédits, isolation des comptes, livraison API à +200, idempotence, statistiques et quota inchangés. Nouveaux contrôles des raccords d’asphalte, de la caméra face à un toit étroit et du cadrage et de l’échelle de la voiture.
- `npm run build` et contrôle de syntaxe des modules ; aucun outil de test ou personnage déverrouillé artificiellement dans la livraison.
- Aperçu navigateur aux formats 320 × 720, 390 × 844, 844 × 390 et 1000 × 800. Plan, Quartier, Rue ; bourg, plage, lac, Parentis ; jour et lumière dorée. Menus Histoires et Équipe, trois niveaux de qualité, coffre et aperçu Premium.
- Tournée interactive achevée : commande sélectionnée, retrait automatique, passage au restaurant, livraison, bilan, gains et statistiques enregistrés. Le délai a entraîné un avis mitigé et +100 crédits, conformément aux règles existantes.
- Ce navigateur ne fournit pas de contexte WebGL : les captures montrent le rendu 3D de secours effectivement testé. Les shaders WebGL ont été compilés et liés séparément avec un contexte GLES2 Mesa/llvmpipe.
- Les captures réelles sont dans `captures-graphismes/`.

## Limites

Les formats mobiles simulés ne mesurent pas la fluidité sur un téléphone physique. Le rendu WebGL complet, les reflets animés et sa fluidité restent à confirmer sur les appareils des joueurs. Le plan est toujours conservé au dézoom maximal, avec passage aux quartiers en 3D à l’approche.

Aucune modification des fichiers de progression, des règles de récompenses, des API, de la base de données ou du partage privé du site.
