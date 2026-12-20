const titles={tour:'Ta tournée',stories:'Histoires du coin',regulars:'Les habitués',rewards:'Tes gains et remises',places:'Autour de toi',community:'La vie du quartier',souvenirs:'Mon carnet d’escales'};

export function initGameScreen(){
  const $=id=>document.getElementById(id);
  const panel=$('screen-panel'),orders=$('orders-drawer'),toggle=$('orders-toggle');
  let selectedView,opener;
  const put=(element,target)=>$(target).append(element);
  $('header-menu').querySelector('.header-menu-panel').append($('guide-launch'),$('end-round'));
  put($('habitues'),'screen-regulars');
  put($('histoires'),'screen-stories');
  put(document.querySelector('.intro'),'screen-tour');
  put(document.querySelector('.hero-actions'),'screen-tour');
  put($('challenge-card'),'screen-tour');
  put($('local-mission'),'screen-tour');
  put(document.querySelector('.play-controls .record'),'screen-tour');
  put($('regulars-link'),'screen-tour');
  for(const id of ['reward-card','delivery-rewards','round-reviews'])put($(id),'screen-rewards');
  put(document.querySelector('.invite-card'),'screen-rewards');
  put($('restaurant-directory-panel'),'screen-places');
  put($('local-directory'),'screen-places');
  put($('order-panel'),'orders-drawer');
  put($('regular-request'),'order-panel');
  put($('map-arrivals'),'order-panel');
  put($('round-start-notice'),'map-stage');
  document.querySelector('.sidebar').hidden=true;

  function closeOrders(focus=false){orders.hidden=true;toggle.setAttribute('aria-expanded','false');if(focus)toggle.focus({preventScroll:true});}
  function closePanel(focus=false,announce=true){
    const wasOpen=!panel.hidden;
    panel.hidden=true;selectedView=undefined;
    document.querySelectorAll('[data-screen]').forEach(button=>button.setAttribute('aria-expanded','false'));
    if(focus&&opener?.isConnected)opener.focus({preventScroll:true});
    if(wasOpen&&announce)setTimeout(()=>document.dispatchEvent(new Event('game-panel-closed')),0);
  }
  function openOrders(focus=true){
    closePanel();orders.hidden=false;toggle.setAttribute('aria-expanded','true');toggle.classList.remove('has-new');
    if(focus)($('order-list').querySelector('button:not(:disabled)')??$('orders-close')).focus({preventScroll:true});
  }
  function open(view,button){
    if(!titles[view])return;
    closeOrders();selectedView=view;opener=button??document.querySelector(`[data-screen="${view}"]`);
    $('screen-panel-title').textContent=titles[view];panel.hidden=false;
    document.querySelectorAll('.screen-view').forEach(node=>node.hidden=node.id!==`screen-${view}`);
    document.querySelectorAll('[data-screen]').forEach(node=>node.setAttribute('aria-expanded',String(node.dataset.screen===view)));
    $('journal-tabs').hidden=!['stories','regulars'].includes(view);
    document.dispatchEvent(new CustomEvent('game-screen-open',{detail:view}));
    $('screen-panel-title').focus({preventScroll:true});
  }
  for(const button of document.querySelectorAll('[data-screen]'))button.addEventListener('click',()=>{
    if(!panel.hidden&&selectedView===button.dataset.screen)closePanel(true);else open(button.dataset.screen,button);
  });
  toggle.addEventListener('click',()=>orders.hidden?openOrders():closeOrders(true));
  $('orders-close').addEventListener('click',()=>closeOrders(true));
  $('screen-panel-close').addEventListener('click',()=>closePanel(true));
  $('regulars-link').addEventListener('click',event=>{event.preventDefault();open('regulars');});
  document.addEventListener('pointerdown',event=>{
    if(document.querySelector('dialog[open]'))return;
    if(!panel.hidden&&!panel.contains(event.target)&&!event.target.closest('[data-screen], #map-local, #header-menu'))closePanel(false,!event.target.closest('#full-action'));
    if(!orders.hidden&&!orders.contains(event.target)&&!toggle.contains(event.target))closeOrders();
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||document.querySelector('dialog[open]')||$('header-menu').open)return;
    if(!orders.hidden){closeOrders(true);event.preventDefault();}else if(!panel.hidden){closePanel(true);event.preventDefault();}
  });
  for(const button of [$('start'),$('challenge-action'),$('express-action'),$('express-quick'),$('guide-launch'),$('team'),$('stats-open'),$('help'),$('settings-open'),$('music-open')])button.addEventListener('click',()=>closePanel(false,!['start','challenge-action','express-action','express-quick','guide-launch'].includes(button.id)));

  return{
    open,openOrders,closeOrders,
    togglePlaces(){if(panel.hidden||selectedView!=='places'){open('places',$('map-local'));return true;}closePanel(true);return false;},
    closeAll(){closeOrders();closePanel();},
    panelOpen(){return !panel.hidden;},
    setPlaying(playing){$('orders-prompt').hidden=playing;$('screen-live-note').hidden=!playing;},
    newOrders(){if(orders.hidden)toggle.classList.add('has-new');},
    select(keep=false){
      toggle.classList.remove('has-new');
      if(keep)return;
      const focused=orders.contains(document.activeElement);
      closeOrders();
      if(focused)($('map-pickup').hidden?toggle:$('map-pickup')).focus({preventScroll:true});
    },
  };
}
