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
export function createMotionPreference(){
  const system=window.matchMedia('(prefers-reduced-motion: reduce)'),control=document.getElementById('motion-reduced');let chosen=false;
  try{chosen=localStorage.getItem('tournee-express-motion')==='reduced';}catch{}
  control.checked=chosen;
  const refresh=()=>document.body.classList.toggle('motion-reduced',chosen||system.matches);refresh();system.addEventListener('change',refresh);
  control.addEventListener('change',()=>{chosen=control.checked;try{localStorage.setItem('tournee-express-motion',chosen?'reduced':'normal');}catch{}refresh();window.dispatchEvent(new Event('game-motion-change'));});
  return{get matches(){return chosen||system.matches;},addEventListener(type,fn){system.addEventListener(type,fn);window.addEventListener('game-motion-change',fn);}};
}
