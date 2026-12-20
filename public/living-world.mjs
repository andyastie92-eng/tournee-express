export const communityMilestones=[
 {goal:12,name:'La terrasse fleurie',copy:'Des jardinières apparaissent sur la place.'},
 {goal:40,name:'Les guirlandes du quartier',copy:'La place se pare de fanions colorés.'},
 {goal:100,name:'La fresque des pins',copy:'Une fresque originale rejoint le quartier.'},
 {goal:250,name:'La fête de la place',copy:'Des tables et des parasols réunissent le village.'},
];
export const seasons={
 spring:{name:'Printemps des pins',flowers:'#d8b0af',sand:'#e0d1ab',copy:'Les terrasses reprennent vie, entre les pins et les premiers rayons.'},
 summer:{name:'Été sur la côte',flowers:'#e5bb6e',sand:'#e3cf9d',copy:'Les vélos reviennent sur la côte et les soirées s’étirent au bord du lac.'},
 autumn:{name:'Automne landais',flowers:'#bd9067',sand:'#cfbd9d',copy:'La lumière devient cuivrée. Les pins restent verts et les jardins se réchauffent.'},
 winter:{name:'Hiver au village',flowers:'#b5c5b4',sand:'#d5ccba',copy:'Les lumières du village accompagnent les petits trajets de fin de journée.'},
};
export function seasonFor(date=new Date(),choice='auto'){
 if(Object.hasOwn(seasons,choice))return choice;
 const month=Number(new Intl.DateTimeFormat('fr-FR',{month:'numeric',timeZone:'Europe/Paris'}).format(date));
 return month>=3&&month<=5?'spring':month>=6&&month<=8?'summer':month>=9&&month<=11?'autumn':'winter';
}
let choice='auto';try{if(typeof localStorage!=='undefined')choice=localStorage.getItem('tournee-express-season')||'auto';}catch{}
export const sceneSeason=seasonFor(new Date(),choice);
export function communityStage(total){return communityMilestones.filter(m=>total>=m.goal).length;}
export function encounterFor(id,visits){
 const stories={
  christian:[['L’atelier ferme enfin. « Ce soir, j’ai réparé mon premier vélo tout seul ! »',['Bravo pour cette première !','Profite bien de ta soirée.']],['« J’ai gardé un coin de la terrasse pour dîner tranquille. »',['Tu as bien raison.','Bonne pause, Christian !']]],
  lou:[['« On a rangé les planches juste avant la pluie. Maintenant, place au repas ! »',['Bien joué l’équipe !','Bonne soirée au sec.']],['« Mon ami découvre la côte pour la première fois. »',['Bienvenue dans les Landes !','Montre-lui ton coin préféré.']]],
  mireille:[['« Ma petite-fille a préparé un dessin pour notre soirée pizza. »',['Voilà une belle soirée.','Un bonjour à vous deux !']],['« On a installé des fleurs sur le balcon aujourd’hui. »',['Ça doit être joli !','Profitez bien de votre balcon.']]],
  laurie:[['« Première soirée dans mon nouvel appartement. Il manque encore les chaises ! »',['Un beau nouveau départ !','Le premier repas compte aussi.']],['« Ce soir, on se retrouve entre amis, sans occasion particulière. »',['C’est déjà une bonne occasion.','Profitez bien de ce moment !']]],
  alex:[['« La journée était longue. Ça fait du bien de se poser cinq minutes. »',['Bonne pause à toi.','Prends le temps de souffler.']],['« J’ai invité mon voisin pour partager les pâtes. »',['Une belle façon de se rencontrer.','Bon repas à vous deux !']]],
  jeremy:[['« Le lac était tout calme. J’ai pris le temps de regarder le soleil descendre. »',['Ça fait du bien, ces moments.','Tu as choisi une belle pause.']],['« Les copains arrivent. On a réussi à trouver une soirée ensemble ! »',['Profitez des retrouvailles !','Une bonne soirée en perspective.']]],
 };
 const next={
  christian:[['« Le vélo roule enfin. Dimanche, je retrouve les copains au lac. »',['Une belle récompense après l’atelier !','Bonne balade à vous tous.']],['« Mon voisin m’a demandé de lui apprendre à réparer une crevaison. »',['C’est chouette de transmettre.','Il a trouvé le bon voisin !']]],
  lou:[['« On a ramassé quelques déchets sur la plage avant de rentrer. »',['Merci de prendre soin de ce coin.','Un bon repas après la promenade !']],['« Ce soir, chacun raconte son meilleur souvenir de l’été. »',['Voilà de quoi prolonger la soirée.','Profitez bien de ces retrouvailles.']]],
  mireille:[['« Les fleurs ont repris. Même mon voisin s’arrête pour les regarder. »',['Votre balcon fait des heureux.','Ça doit égayer la rue !']],['« On a ajouté une assiette pour la nouvelle voisine. »',['Un bel accueil dans le quartier.','Bon repas à toutes les deux !']]],
  laurie:[['« Les chaises sont arrivées ! Le premier dîner entre amis est prêt. »',['L’appartement prend vie !','Profitez de votre première tablée.']],['« On a décidé de garder un soir par mois pour se retrouver ici. »',['Une belle habitude à garder.','Ces moments font du bien.']]],
  alex:[['« Mon voisin m’a appris sa recette de pesto. À mon tour de l’inviter. »',['Le quartier se retrouve à table.','Bon dîner à vous deux !']],['« Aujourd’hui, j’ai pris une vraie pause au parc. Ça change tout. »',['Garde un peu de ce calme ce soir.','Tu as bien fait de souffler.']]],
  jeremy:[['« J’ai montré mon petit coin du lac à un ami. Il veut déjà revenir. »',['Les bons coins se partagent.','Une nouvelle balade en perspective !']],['« Les copains ont apporté le dessert. Moi, j’ai choisi le repas. »',['Chacun sa spécialité !','Profitez de cette soirée ensemble.']]],
 };
 const entry=stories[id];if(!entry)return null;entry.push(...next[id]);const chapter=Math.min(entry.length-1,Math.floor(Math.max(0,visits-1)/2));
 return {id:`${id}:${chapter}`,line:entry[chapter][0],answers:entry[chapter][1],after:['Merci pour ce petit mot. À une prochaine tournée !','Ça fait plaisir. Bonne route à toi !'][chapter%2]};
}
