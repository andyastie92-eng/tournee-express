const percentile=(values,p)=>{const a=[...values].sort((a,b)=>a-b);return a[Math.min(a.length-1,Math.floor(a.length*p))]??0;};
export function createRenderBudget(changed=()=>{}){
  let scale=1,last=0,checked=0,good=0,bad=0;const costs=[],intervals=[];
  return {
    get scale(){return scale;},
    reset(){last=0;checked=0;costs.length=intervals.length=0;good=bad=0;},
    sample(now,cost,automatic=true){
      if(!Number.isFinite(cost)||cost<0)return;
      costs.push(cost);if(costs.length>90)costs.shift();
      const gap=now-last;if(last&&gap>=5&&gap<250){intervals.push(gap);if(intervals.length>90)intervals.shift();}last=now;
      if(!checked){checked=now;return;}
      if(now-checked<2000||costs.length<30)return;checked=now;
      const slow=percentile(costs,.95)>29||(intervals.length>=30&&percentile(intervals,.95)>48);
      if(!automatic)return;
      bad=slow?bad+1:0;good=!slow&&percentile(costs,.95)<17?good+1:0;
      let next=scale;if(bad>=2){next=Math.max(.55,scale*.86);bad=0;}else if(good>=5){next=Math.min(1,scale+.05);good=0;}
      if(next!==scale){scale=next;changed(scale);}
    },
    summary(){return{samples:costs.length,median:percentile(costs,.5),p95:percentile(costs,.95),fps:intervals.length>=15?1000/percentile(intervals,.5):null,scale};},
  };
}
// Outil de mesure facultatif : images par seconde, temps de dessin CPU par vue, appels de dessin.
// N'influence ni le jeu ni la qualité automatique. Activé par le réglage ou par ?perf=1.
export const viewOf=zoom=>zoom<.4?'large':zoom<.75?'quartier':'rue';
export const viewNames={rue:'vue rue',quartier:'vue quartier',large:'vue large'};
export function frameStatsLine({fps,cost,gpu,view,draws,triangles,scale}){
  const parts=[fps?Math.round(fps)+' img/s':'— img/s',cost.toFixed(1)+' ms CPU'];
  if(Number.isFinite(gpu))parts.push(gpu.toFixed(1)+' ms GPU');
  if(Number.isFinite(draws))parts.push(draws+' dessins',(triangles>=1000?Math.round(triangles/1000)+' k':triangles)+' tri.');
  if(view)parts.push(viewNames[view]??view);
  if(Number.isFinite(scale))parts.push('réso. '+scale+' %');
  return parts.join(' · ');
}
export function createFrameMeter(output,toggle,scale=()=>null){
  // Rythme = images réellement dessinées sur la dernière seconde (y compris les très lentes).
  const views={rue:[],quartier:[],large:[]},stamps=[];let shown=0,enabled=false;
  const rate=()=>{const span=stamps.length?stamps[stamps.length-1]-stamps[0]:0;return stamps.length>=3&&span>=400?(stamps.length-1)*1000/span:null;};
  try{enabled=new URLSearchParams(location.search).has('perf')||localStorage.getItem('tournee-express-perf-hud')==='on';}catch{}
  const apply=()=>{if(toggle)toggle.checked=enabled;if(output){output.hidden=!enabled;if(!enabled)output.textContent='';}};apply();
  toggle?.addEventListener('change',()=>{enabled=toggle.checked;try{localStorage.setItem('tournee-express-perf-hud',enabled?'on':'off');}catch{}apply();});
  return{
    get enabled(){return enabled;},
    get fps(){return rate();},
    reset(){stamps.length=0;for(const list of Object.values(views))list.length=0;},
    sample(now,cost,{view,draws,triangles,gpu}={}){
      if(!Number.isFinite(cost)||cost<0)return;
      if(stamps.length&&now-stamps[stamps.length-1]>2000)stamps.length=0;
      stamps.push(now);while(stamps.length>2&&now-stamps[0]>1000)stamps.shift();
      if(view&&views[view]){views[view].push(cost);if(views[view].length>90)views[view].shift();}
      if(!enabled||!output||now-shown<250)return;shown=now;
      const fps=rate();
      output.textContent=frameStatsLine({fps,cost,gpu,view,draws,triangles,scale:scale()});
    },
    byView(){
      const known=Object.entries(views).filter(([,list])=>list.length>=10);
      return known.length?' Par vue : '+known.map(([key,list])=>`${viewNames[key]} ${percentile(list,.5).toFixed(1)} ms`).join(' · ')+'.':'';
    },
  };
}
// Temps GPU réel avec EXT_disjoint_timer_query (WebGL 1), seulement quand le compteur est affiché.
// Les résultats arrivent quelques images plus tard ; tout lot touché par un « disjoint » est ignoré.
export function createGpuTimer(gl,{maxPending=4,keep=30}={}){
  let ext=null;try{ext=gl?.getExtension?.('EXT_disjoint_timer_query')??null;}catch{}
  const pending=[],spare=[],results=[];let running=null;
  const drop=()=>{for(const q of pending)spare.push(q);pending.length=0;results.length=0;};
  return{
    get available(){return Boolean(ext);},
    // Médiane des dernières mesures, en millisecondes, ou null.
    get ms(){return results.length>=3?percentile(results,.5):null;},
    begin(enabled){
      if(!ext||running)return;
      if(!enabled){if(pending.length||results.length){drop();}return;}
      if(pending.length>=maxPending)return;
      running=spare.pop()??ext.createQueryEXT();ext.beginQueryEXT(ext.TIME_ELAPSED_EXT,running);
    },
    end(){if(!ext||!running)return;ext.endQueryEXT(ext.TIME_ELAPSED_EXT);pending.push(running);running=null;},
    poll(){
      if(!ext||!pending.length)return;
      while(pending.length){
        const q=pending[0];
        if(!ext.getQueryObjectEXT(q,ext.QUERY_RESULT_AVAILABLE_EXT))break;
        if(gl.getParameter(ext.GPU_DISJOINT_EXT)){drop();return;}
        pending.shift();spare.push(q);
        const ns=Number(ext.getQueryObjectEXT(q,ext.QUERY_RESULT_EXT));
        if(Number.isFinite(ns)&&ns>=0){results.push(ns/1e6);if(results.length>keep)results.shift();}
      }
    },
    reset(){drop();},
  };
}
export function createMotionPreference(){
  const system=window.matchMedia('(prefers-reduced-motion: reduce)'),control=document.getElementById('motion-reduced');let chosen=false;
  try{chosen=localStorage.getItem('tournee-express-motion')==='reduced';}catch{}
  control.checked=chosen;
  const refresh=()=>document.body.classList.toggle('motion-reduced',chosen||system.matches);refresh();system.addEventListener('change',refresh);
  control.addEventListener('change',()=>{chosen=control.checked;try{localStorage.setItem('tournee-express-motion',chosen?'reduced':'normal');}catch{}refresh();window.dispatchEvent(new Event('game-motion-change'));});
  return{get matches(){return chosen||system.matches;},addEventListener(type,fn){system.addEventListener(type,fn);window.addEventListener('game-motion-change',fn);}};
}
