export function createSceneryMotion({enabled,draw,reduced:preferReduced=()=>false}) {
  let timer;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  function sync(){
    const active=!document.hidden&&!reduced.matches&&!preferReduced()&&enabled();
    if(!active){clearTimeout(timer);timer=undefined;return;}
    if(timer!==undefined)return;
    timer=setTimeout(()=>{timer=undefined;if(!document.hidden&&!reduced.matches&&!preferReduced()&&enabled())draw();sync();},1000/12);
  }
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('click',sync);document.addEventListener('game-panel-closed',sync);
  reduced.addEventListener('change',sync);window.addEventListener('game-motion-change',sync);
  return {sync};
}
