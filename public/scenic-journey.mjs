export const souvenirPlaces=[
  {id:'plage',name:'Les embruns de la plage',icon:'≈',color:'#67b7b6',copy:'Une escale au bord de l’océan.'},
  {id:'lac',name:'Le calme du lac',icon:'◌',color:'#81b4c3',copy:'Un petit détour par les rives du lac.'},
  {id:'foret',name:'Sous les pins',icon:'♧',color:'#84a57b',copy:'Une livraison à l’ombre de la forêt.'},
  {id:'bourg',name:'Les voisins du bourg',icon:'⌂',color:'#d2a679',copy:'Les petites rues et les repas entre voisins.'},
  {id:'parentis',name:'Un soir à Parentis',icon:'◎',color:'#c6a9c5',copy:'La place, les jardins et les retrouvailles.'},
];
export function souvenirRegion(point){
  const text=`${point?.daily??''} ${point?.general??''}`;
  if(/Parentis|Passerelle|Les Jardins|La Place/.test(text))return 'parentis';
  if(/Lac|Navarrosse|Le Port|Belvédère/.test(text))return 'lac';
  if(/Clairière|Forêt/.test(text))return 'foret';
  if(/Plage|Côte|Dunes|Villas|Promenade|Front de mer/.test(text))return 'plage';
  return 'bourg';
}
const vignettes={
 plage:['Un repas face aux vagues','Les amis se retrouvent','Retour de promenade'],
 lac:['La pause au bord du lac','Les assiettes sont prêtes','Un dîner après la balade'],
 foret:['La pause sous les pins','Un repas dans la clairière','Le retour du grand air'],
 bourg:['La soirée entre voisins','Le dîner après le marché','La petite pause du quartier'],
 parentis:['Une tablée à Parentis','Les retrouvailles du soir','Le repas dans les jardins'],
};
export function orderVignette(order){const choices=vignettes[souvenirRegion(order.destination)];return choices[Math.abs(order.slot??0)%choices.length];}

export function createSouvenirStore(storage){
  let account='',state={};
  function read(){try{const raw=JSON.parse(storage.getItem('tournee-express-souvenirs:'+account)||'{}');for(const p of souvenirPlaces)if(raw?.[p.id]&&Number.isInteger(raw[p.id].visits)&&raw[p.id].visits>0)state[p.id]={visits:Math.max(state[p.id]?.visits??0,Math.min(99999,raw[p.id].visits))};}catch{}}
  return{
    account(value){if(value!==account){account=value||'';state={};if(account)read();}},
    get entries(){return structuredClone(state);},
    remember(point){if(!account)return null;read();const id=souvenirRegion(point),fresh=!state[id];state[id]={visits:Math.min(99999,(state[id]?.visits??0)+1)};let saved=true;try{storage.setItem('tournee-express-souvenirs:'+account,JSON.stringify(state));}catch{saved=false;}return{place:souvenirPlaces.find(p=>p.id===id),fresh,saved};},
  };
}

export function initScenicJourney({open,share}){
  const $=id=>document.getElementById(id),store=createSouvenirStore({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
  let minimized=false,invitation=true,lastSouvenir=null,discoveries=[];
  try{invitation=localStorage.getItem('tournee-express-invitation')!=='off';}catch{}
  $('speedfood-invitations').checked=invitation;
  $('welcome-goal-slot').append(document.querySelector('.next-goal'));
  $('screen-souvenirs').append($('souvenir-carnet'));
  $('result-rewards').after(document.querySelector('#result-dialog .result-actions'));
  $('story-open').after($('result-speedfood'));
  $('souvenir-open').addEventListener('click',()=>open('souvenirs',$('souvenir-open')));
  // La carte d'accueil se souvient d'avoir été réduite (utile sur téléphone, où elle cache la carte).
  const applyMinimized=()=>{$('welcome-card').classList.toggle('is-minimized',minimized);$('welcome-hide').textContent=minimized?'Mon objectif':'Réduire';$('welcome-hide').setAttribute('aria-expanded',String(!minimized));};
  try{minimized=localStorage.getItem('tournee-express-welcome-minimized')==='1';}catch{}
  applyMinimized();
  $('welcome-hide').addEventListener('click',()=>{minimized=!minimized;applyMinimized();try{localStorage.setItem('tournee-express-welcome-minimized',minimized?'1':'0');}catch{}});
  $('welcome-places').addEventListener('click',()=>open('places',$('welcome-places')));
  $('souvenir-share').addEventListener('click',share);
  function preference(value){invitation=value;$('speedfood-invitations').checked=value;try{localStorage.setItem('tournee-express-invitation',value?'on':'off');}catch{}if(!value)$('result-speedfood').hidden=true;}
  $('speedfood-invitations').addEventListener('change',()=>preference($('speedfood-invitations').checked));
  $('result-speedfood-hide').addEventListener('click',()=>preference(false));
  function render(){
    const entries=store.entries,collected=Object.keys(entries).length;
    $('souvenir-count').textContent=`${collected} / ${souvenirPlaces.length}`;
    $('souvenir-list').replaceChildren(...souvenirPlaces.map(place=>{
      const card=document.createElement('article');card.className='souvenir-card';card.dataset.collected=String(Boolean(entries[place.id]));card.style.setProperty('--souvenir',place.color);
      const art=document.createElement('span');art.className='souvenir-art';art.textContent=place.icon;art.setAttribute('aria-hidden','true');
      const title=document.createElement('strong');title.textContent=place.name;
      const copy=document.createElement('small');copy.textContent=entries[place.id]?`${entries[place.id].visits} escale${entries[place.id].visits>1?'s':''} · Souvenir découvert`:place.copy;
      card.append(art,title,copy);return card;
    }));
  }
  render();
  return{
    update({playing,driver}){$('welcome-card').hidden=playing;$('welcome-driver').dataset.courier=driver.id;$('welcome-driver-name').textContent=driver.name;},
    wallet(wallet){store.account(wallet?.accountKey);render();},
    remember(point){lastSouvenir=store.remember(point);if(lastSouvenir?.fresh)discoveries.push(lastSouvenir.place.name);render();},
    start(){lastSouvenir=null;discoveries=[];$('souvenir-share').hidden=true;},
    finish(delivered){
      $('result-speedfood').hidden=!invitation||!delivered;
      $('result-souvenir').hidden=!lastSouvenir;
      if(lastSouvenir)$('result-souvenir').textContent=discoveries.length?`Souvenir${discoveries.length>1?'s':''} découvert${discoveries.length>1?'s':''} · ${discoveries.join(' · ')}. Aucun crédit supplémentaire.`:`${lastSouvenir.fresh?'Nouveau souvenir':'Une nouvelle escale'} · ${lastSouvenir.place.name}${lastSouvenir.saved?'':' · Disponible pour cette session'}. Aucun crédit supplémentaire.`;
      $('souvenir-share').hidden=!delivered;
    },
  };
}
