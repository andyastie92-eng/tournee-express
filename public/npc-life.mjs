import { portraitIndex,courierPortraits } from './characters.mjs';
import { destinations,restaurants,getRoads,width,height } from './map.mjs';
import { npcFaces,npcModelKey } from './npc-models.mjs';
export { npcFaces,npcModelKey };

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:0});
const facing=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2;
const clamp=n=>Math.max(0,Math.min(1,n));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
const pathLength=path=>path.slice(1).reduce((sum,p,i)=>sum+distance(path[i],p),0);
function along(path,t){let remaining=pathLength(path)*clamp(t);for(let i=1;i<path.length;i++){const length=distance(path[i-1],path[i]);if(remaining<=length)return mix(path[i-1],path[i],length?remaining/length:0);remaining-=length;}return path.at(-1);}
export function insideFootprint(p,polygon){let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
const segmentDistance=(p,a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1));return Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t);};

export function createNpcLife({objects,facades}){
  const buildings=objects.filter(o=>o.footprint),roads=getRoads();
  // Decorative pedestrians never use the delivery road graph as a footpath.
  function safe(p,radius=.8,roadClearance=7.8){
    return buildings.every(b=>!insideFootprint(p,b.footprint)&&b.footprint.every((a,i)=>segmentDistance(p,a,b.footprint[(i+1)%b.footprint.length])>radius))&&
      roads.every(line=>line.every((b,i)=>!i||segmentDistance(p,line[i-1],b)>roadClearance+radius));
  }
  function safePath(a,b){return Array.from({length:17},(_,i)=>mix(a,b,i/16)).every(p=>safe(p));}
  const ambience=[],terraces=[];
  function add(id,profile,at,pose='idle',turn=0,to){if(!safe(at)||(to&&!safePath(at,to)))return;ambience.push({id,profile,at,pose,turn,to});return true;}
  // These seats already exist in the promenade and Parentis square.
  add('promenade-reader',15,{x:153.95,y:254},'read',Math.PI/2);
  add('promenade-walk',14,{x:151,y:239},'walk',0,{x:151,y:269});
  add('promenade-cycle',13,{x:161.8,y:239},'cycle',0,{x:161.8,y:269});
  add('market-neighbour-a',10,{x:648.5,y:306},'talk',-Math.PI/2);
  add('market-neighbour-b',11,{x:651.3,y:306},'talk',Math.PI/2);
  add('parentis-reader',7,{x:798,y:497.8},'read',Math.PI);
  add('parentis-neighbour-a',12,{x:804.5,y:482.5},'talk',-Math.PI/2);
  add('parentis-neighbour-b',15,{x:807.3,y:482.5},'talk',Math.PI/2);
  // Households and restaurant terraces share the same frontage as their building.
  for(const [index,place]of [...destinations,...restaurants].entries()){
    if(index%3)continue;const at=facades.get(place);if(!at)continue;
    const forward={x:-Math.sin(at.turn),y:Math.cos(at.turn)};
    add(`resident-${index}`,10+index%6,{x:at.x+forward.x*.9,y:at.y+forward.y*.9},index%2?'talk':'idle',at.turn);
    if(index>=destinations.length){
      // Freestanding terrace scene, only where the complete space is clear.
      const table={x:at.x+Math.cos(at.turn)*3.7,y:at.y+Math.sin(at.turn)*3.7};
      const left={x:table.x-Math.cos(at.turn)*1.5,y:table.y-Math.sin(at.turn)*1.5};
      const right={x:table.x+Math.cos(at.turn)*1.5,y:table.y+Math.sin(at.turn)*1.5};
      if(safe(table,2)&&safe(left)&&safe(right)){
        add(`terrace-${index}-a`,11,left,'dine',at.turn-Math.PI/2);add(`terrace-${index}-b`,12,right,'dine',at.turn+Math.PI/2);
        terraces.push({...table,turn:at.turn});
      }
    }
  }
  for(const [i,place]of destinations.entries()){
    if(!/Lac|Navarrosse/.test(place.daily))continue;const at=facades.get(place);if(!at)continue;
    const a={x:at.x+Math.sin(at.turn)*1.6+Math.cos(at.turn)*2,y:at.y-Math.cos(at.turn)*1.6+Math.sin(at.turn)*2};
    const b={x:a.x-Math.cos(at.turn)*4,y:a.y-Math.sin(at.turn)*4};add('lake-walk-'+i,10+i%6,a,'walk',at.turn,b);
  }
  let handoff=null;
  const phaseAt=(time,seed,reduced,pace=.62)=>reduced?0:Math.floor((time/1000*pace+seed*.37)%1*12);
  function actor(profile,at,pose,turn,time,seed,reduced,bag=false,pace){let phase=phaseAt(time,seed,reduced,pace??(pose==='walk'?1.55/3.8:.62));if(['idle','read','dine','talk'].includes(pose))phase=Math.floor(phase/3)*3;if(pose==='receive')phase=0;return{profile,...at,pose,turn,phase,bag};}
  function deliveryActors(state,car,now,reduced){
    const {order,address,driver,started}=state,elapsed=Math.max(0,now-started)/1000;
    const walk=Math.max(.65,pathLength(state.path)/4.5),contact=.6+walk;
    const left=distance(car,state.car)>1.5;
    const received=reduced||left||!state.walkable||elapsed>contact+.55;
    const recipient=actor(portraitIndex(order,destinations.indexOf(order.destination)),address,received?(elapsed>contact+1.6?'idle':'wave'):'receive',address.turn,now,order.slot??0,reduced,received);
    recipient.fade=reduced?1:clamp((state.duration-(now-started))/1200);const result=[recipient];
    if(!reduced&&!left&&state.walkable&&elapsed<contact+walk+1.25){
      const returning=elapsed>contact+.75,t=returning?1-clamp((elapsed-contact-.75)/walk):clamp((elapsed-.6)/walk);
      const direction=facing(along(state.path,Math.max(0,t-.025)),along(state.path,Math.min(1,t+.025))),turn=direction+(returning?Math.PI:0);
      // Stop an arm's length away: both pairs of hands meet at the bag handle.
      const position=along(state.path,t);
      result.push(actor(driver,position,t>.97?'receive':elapsed<.6?'receive':'walk',t>.97?address.turn+Math.PI:turn,now,2,false,!received,4.5/3.8));
    }
    return result;
  }
  function frame(camera,car,orders,{time=performance.now(),detail=1,reduced=false}={}){
    if(camera.zoom<.38)return [];
    const candidates=[];
    if(handoff){if(time-handoff.started>handoff.duration)handoff=null;else candidates.push(...deliveryActors(handoff,car,time,reduced));}
    for(const order of orders){
      if(handoff?.order.destination===order.destination)continue;
      const address=facades.get(order.destination);if(address)candidates.push(actor(portraitIndex(order,destinations.indexOf(order.destination)),address,'idle',address.turn,time,order.slot??0,reduced));
    }
    for(const [i,item]of ambience.entries()){
      if(orders.some(o=>distance(facades.get(o.destination)??o.destination,item.at)<3)||(handoff&&distance(handoff.address,item.at)<3))continue;
      let at=item.at,turn=item.turn,pose=item.pose;
      if(item.to){
        const period=distance(item.at,item.to)/(pose==='cycle'?3.8:1.55),cycle=reduced?0:(time/1000+i*13)%(period*2+4),back=cycle>period+2;
        const progress=clamp((back?cycle-period-2:cycle)/period);at=mix(back?item.to:item.at,back?item.at:item.to,progress);turn=facing(back?item.to:item.at,back?item.at:item.to);
        if(progress===1)pose=pose==='cycle'?'cycle':'idle';
      }
      candidates.push(actor(item.profile,at,pose,turn,time,i+8,reduced));
    }
    const limit=detail===0?4:detail===2?12:8,maxDepth=detail===0?125:detail===2?255:190;
    return candidates.map((a,index)=>{const p=camera.project(a,3);return {...a,screen:p,priority:index<orders.length+2?0:1};})
      .filter(a=>a.screen.visible!==false&&a.screen.depth<maxDepth&&a.screen.x>-35&&a.screen.x<width+35&&a.screen.y>-60&&a.screen.y<height+60)
      .sort((a,b)=>a.priority-b.priority||a.screen.depth-b.screen.depth).slice(0,limit)
      .map(a=>({...a,lod:a.screen.depth<(detail===2?105:75)?detail===0?1:2:a.screen.depth<135?1:0,opacity:(a.fade??1)*smooth((maxDepth-a.screen.depth)/28)*smooth((camera.zoom-.38)/.16)}));
  }
  function deliver(order,car,driver='andy',time=performance.now(),parked=true){
    const address=facades.get(order.destination);if(!address)return;
    const theta=(car.angle??0)*Math.PI/180,origin={x:car.x-Math.cos(theta)*7.3,y:car.y-Math.sin(theta)*7.3,z:0};
    // The existing access line is checked before letting the courier walk along it.
    const stop={x:address.x-Math.sin(address.turn)*2.12,y:address.y+Math.cos(address.turn)*2.12};
    const normal={x:-Math.sin(theta),y:Math.cos(theta)},side=Math.sign((address.x-car.x)*normal.x+(address.y-car.y)*normal.y)||1;
    const forward={x:Math.cos(theta),y:Math.sin(theta)},longitudinal=(stop.x-car.x)*forward.x+(stop.y-car.y)*forward.y;
    const corner={x:origin.x+normal.x*side*4.2,y:origin.y+normal.y*side*4.2},entry={x:car.x+forward.x*longitudinal+normal.x*side*4.2,y:car.y+forward.y*longitudinal+normal.y*side*4.2};
    const candidate=[origin,corner,entry,stop];
    const clearPath=path=>path.slice(1).every((b,i)=>Array.from({length:25},(_,j)=>mix(path[i],b,j/24)).every(p=>(Math.abs((p.x-car.x)*forward.x+(p.y-car.y)*forward.y)>6.7||Math.abs((p.x-car.x)*normal.x+(p.y-car.y)*normal.y)>3.7)&&buildings.every(o=>!insideFootprint(p,o.footprint)&&o.footprint.every((a,k)=>segmentDistance(p,a,o.footprint[(k+1)%o.footprint.length])>.65))));
    const path=clearPath(candidate)?candidate:[origin,stop],walkable=parked&&clearPath(path);
    handoff={order,address,origin,path,walkable,car:{...car},driver:courierPortraits[driver]??0,started:time,duration:(1.85+Math.max(.65,pathLength(path)/4.5)*2)*1000};
  }
  return{frame,deliver,reset(){handoff=null;},ambience,terraces,dressing:terraceDressing(terraces)};
}

function terraceDressing(terraces){
  const faces=[];
  for(const at of terraces){
    function box(x,y,z,w,d,h,color){
      const a=[{x:x-w/2,y:y-d/2,z},{x:x+w/2,y:y-d/2,z},{x:x+w/2,y:y+d/2,z},{x:x-w/2,y:y+d/2,z}],b=a.map(p=>({...p,z:z+h}));
      for(const shape of[b,...a.map((p,i)=>[p,a[(i+1)%4],b[(i+1)%4],b[i]])])faces.push([shape.map(p=>({x:at.x+p.x*Math.cos(at.turn)-p.y*Math.sin(at.turn),y:at.y+p.x*Math.sin(at.turn)+p.y*Math.cos(at.turn),z:p.z})),color,'wood']);
    }
    box(0,0,2.77,1.9,2.5,.18,'#b59a74');box(0,0,.03,.24,.24,2.74,'#53645a');
    for(const side of[-1,1]){
      box(side*1.5,0,1.6,1.15,1.2,.15,'#ae9671');box(side*2.03,0,1.6,.15,1.2,1.4,'#ae9671');
      for(const dy of[-.4,.4])box(side*1.5,dy,.03,.13,.13,1.57,'#586a5d');
    }
    box(0,0,2.95,.28,.28,.34,'#c7dccb');
  }
  return faces;
}

// Software rendering must not draw people through a cached building backdrop.
export function npcOccluded(actor,camera,obstacles){
  const dx=actor.x-camera.eye[0],dy=actor.y-camera.eye[1];
  return obstacles.some(o=>o.footprint&&o.footprint.some((a,i)=>{
    const b=o.footprint[(i+1)%o.footprint.length],ex=b.x-a.x,ey=b.y-a.y,det=dx*ey-dy*ex;if(Math.abs(det)<1e-8)return false;
    const ax=a.x-camera.eye[0],ay=a.y-camera.eye[1],t=(ax*ey-ay*ex)/det,u=(ax*dy-ay*dx)/det;
    return t>0&&t<.98&&u>=0&&u<=1&&camera.eye[2]+(6.1-camera.eye[2])*t<o.height;
  }));
}
