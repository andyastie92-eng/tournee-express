# La vie du quartier — 5 décembre 2026

## Cette version

- Qualité automatique avec fenêtres de mesure, baisse progressive de résolution après ralentissements durables, remontée plus lente et choix Fluidité/Détails conservés. Indication du coût CPU médian et p95 dans Réglages ; aucun changement de l’horloge du jeu.
- Rendu de secours : terrain échantillonné à 480 × 300, arbres et façades à plusieurs niveaux de détail, matériaux simplifiés en Fluidité. Silhouettes, fenêtres et enseignes restent visibles au loin.
- Relief côtier arrondi avec matériau de sable dédié, pins et jardinières déclinés selon les quatre ambiances. Choix de saison accessible à tout moment entre les tournées.
- Oiseaux et cycliste décoratifs sur un calque léger, supprimés en Fluidité ou en réduction des mouvements. Animation suspendue en arrière-plan et pendant la lecture des panneaux.
- La caméra considère aussi les couronnes des arbres qui coupent la ligne vers la voiture.
- Rencontres fictives pour les six habitués : deux chapitres, deux petits mots au choix, réponses mémorisées localement par compte, portraits existants réutilisés, aucun effet sur les gains.
- Carte postale composée d’une vraie vue du moteur, du livreur, du score et d’un message personnel ; prévisualisation, image à enregistrer et partage natif seulement sur demande. Formats Story et Carré conservés.
- Quartier collectif volontaire : paliers décoratifs à 12, 40, 100 et 250 livraisons. Registre serveur indexé par tournée et séquence, alimenté exclusivement par les livraisons déjà validées. Seules les tournées commencées après l’inscription participent. Retrait sans effacer les contributions acquises. Aucun crédit ni jeton supplémentaire.
- Parcours Entre amis fondé sur le Rush existant, avec scénario et livreur Alex identiques à date égale. Le score annoncé par un lien reste distingué d’un classement validé.
- Pause Speed Food, lien direct vers le site, accès aux remises et parrainage inchangé. Aucun restaurant réel ou témoignage ajouté sans contenu autorisé.
- Retours privés à Andy, limités à trois par jour et compte. Mesures d’usage facultatives, au plus une action de chaque type par jour et compte, sans service tiers. Tableau réservé à l’administrateur existant ; clics et commandes ne sont pas assimilés.

## Vérifications

`npm test` utilise la vraie API et une base SQLite migrée. Il couvre les anciennes sauvegardes et reprises, l’isolation des comptes, +200 crédits, idempotence, statistiques et quota, ainsi que l’adhésion collective, la non-duplication, le retrait, les indicateurs bornés, la confidentialité des retours et le contrôle de l’administrateur. Géométrie, paliers, saisons, cadrage et adaptation de qualité sont aussi contrôlés.

Dans le navigateur d’aperçu : 320 × 720, 390 × 844, 844 × 390 et 1000 × 800 ; plan, quartier et suivi ; bourg, plage, lac et Parentis ; éclairages jour/doré ; Fluidité et Détails ; réduction des mouvements ; guide complet de neuf étapes et trois livraisons simulées ; deux tournées normales successives terminées à l’heure ; crédits +200 par livraison et pièces +270 pour le restaurant premium ; deux contributions collectives sans doublon ; sauvegarde relue avec 540 pièces et 82 jetons ; changement d’ambiance ; rencontre et réponse relues ; carte postale personnalisée, formats et aperçu ; retour privé transmis puis lu dans le tableau administrateur ; préparation du Rush entre amis.

Les essais et les données de démonstration sont isolés dans l’aperçu local. Sa base en mémoire se réinitialise au redémarrage de l’outil d’aperçu ; la base de production n’a reçu aucune donnée de test.

## Comparaison de rendu

Comparaison locale sur les mêmes 60 positions, après dix positions de chauffe, dimensions internes 920 × 575, ordre avant/après alterné. Avant : source publiée de la version 53. Après : nouveaux modules. Coût CPU du rendu de secours uniquement, sans le coût de l’interface ni mesure du compositeur.

| Mesure | Avant | Après |
| --- | ---: | ---: |
| Médiane CPU | 90,9 ms | 66,5 ms |
| p95 CPU | 109,3 ms | 86,0 ms |

Baisse d’environ 27 % de la médiane dans cet essai. Les valeurs dépendent du navigateur de test et ne constituent pas une mesure de FPS sur téléphone. L’essai initial sur animation révélait une cadence imposée par l’environnement ; il n’a pas été utilisé pour annoncer un FPS.

## Limites

Le navigateur ne fournit pas de contexte WebGL. Les captures représentent le rendu de secours testé. Les shaders du rendu avancé, y compris le matériau de sable, ont été compilés et liés avec GLES2 Mesa/llvmpipe ; le rendu complet WebGL et la fluidité sur téléphone physique restent à confirmer. Les objectifs de 30/60 images par seconde restent des cibles, pas des résultats mesurés sur appareil.

Le partage natif dépend du navigateur : l’enregistrement de l’image reste disponible. Aucun partage vers un réseau social n’a été envoyé pendant les essais. Aucun chiffre d’affaires attribué au jeu n’est annoncé. Les autorisations privées du site restent identiques.

Les règles de récompenses, le code de progression, le générateur et validateur des tournées, les API de récompenses et de statistiques n’ont pas été modifiés. Seule une migration additive crée les tables communautaires.
