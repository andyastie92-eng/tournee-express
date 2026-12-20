import {carLogoFinish} from './car-logo.mjs';
// Faces are shared by both renderers. Local +Y is the direction a person faces.
import { sceneSeason } from './living-world.mjs';

export const npcProfiles = [
  ['#c9936d','#292b28','#d96a31','#35424b','short',1,1],
  ['#d4a080','#754530','#d96a31','#303e47','bob',.96,.94],
  ['#a56b43','#302721','#d96a31','#35404b','curl',1.04,1.02],
  ['#c69372','#352b25','#e97b30','#313e48','cap',1.02,1.06,'beard'],
  ['#c49579','#a69b83','#536274','#39474f','short',1,1.05,'beard'],
  ['#c49a75','#634c34','#747952','#43534f','curl',1.03,.96],
  ['#d3a184','#6c4633','#d8c6ad','#536275','long',.97,.94],
  ['#d7ad91','#c9c4b8','#b97750','#4f5c59','bob',.93,1.08,'glasses'],
  ['#c6987d','#453a2b','#c4b38e','#52656e','short',1.01,1,'beard'],
  ['#b9886a','#493c2e','#4d6574','#3b4c59','short',1.06,1.12,'beard'],
  ['#b98b66','#51402f','#427675','#465264','curl',.99,1.02],
  ['#c79878','#5b4631','#5d7480','#44525d','short',1.07,.95],
  ['#d4ad8e','#3e3028','#8e7c91','#414c58','bob',.97,1],
  ['#976c4c','#332d25','#bb944e','#4c5c61','short',1.06,1.07],
  ['#dbab89','#ac6936','#657e77','#465463','long',1.01,.98],
  ['#c6a186','#9d998e','#7c8b72','#4c5a5a','short',.97,1.1,'glasses'],
].map(([skin,hair,shirt,trousers,hairStyle,height,build,accessory],portrait)=>
  ({portrait,skin,hair,shirt,trousers,hairStyle,height,build,accessory}));

const p=(x,y,z)=>({x,y,z});
const add=(a,b)=>p(a.x+b.x,a.y+b.y,a.z+b.z);
const mul=(a,s)=>p(a.x*s,a.y*s,a.z*s);
const sub=(a,b)=>p(a.x-b.x,a.y-b.y,a.z-b.z);
const unit=a=>mul(a,1/(Math.hypot(a.x,a.y,a.z)||1));
const cross=(a,b)=>p(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
const cache=new Map();
export const NPC_CACHE_LIMIT=96;
export function npcModelKey(actor){return `${actor.profile}:${actor.pose??'idle'}:${actor.phase??0}:${actor.lod??1}:${actor.bag?1:0}:${sceneSeason}`;}

export function npcFaces(actor){
  const key=npcModelKey(actor);if(cache.has(key))return cache.get(key);
  const profile=npcProfiles[actor.profile]??npcProfiles[10],faces=[];
  const lod=actor.lod??1,n=lod===0?4:lod===1?6:8,phase=(actor.phase??0)/12*Math.PI*2;
  const pose=actor.pose??'idle',seated=['read','dine','cycle'].includes(pose),walking=pose==='walk';
  const winter=sceneSeason==='winter'||sceneSeason==='autumn',wide=profile.build;
  function tube(a,b,r1,r2,color,sides=n){
    const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis.z)>.9?p(0,1,0):p(0,0,1))),v=cross(axis,u);
    const ring=(center,r)=>Array.from({length:sides},(_,i)=>add(center,add(mul(u,Math.cos(i/sides*Math.PI*2)*r),mul(v,Math.sin(i/sides*Math.PI*2)*r))));
    const bottom=ring(a,r1),top=ring(b,r2);faces.push([top,color],[bottom.toReversed(),color]);
    for(let i=0;i<sides;i++){const j=(i+1)%sides;faces.push([[bottom[i],bottom[j],top[j],top[i]],color]);}
  }
  function box(x,y,z,w,d,h,color){
    const a=[p(x-w/2,y-d/2,z),p(x+w/2,y-d/2,z),p(x+w/2,y+d/2,z),p(x-w/2,y+d/2,z)],b=a.map(q=>({...q,z:z+h}));
    faces.push([b,color]);for(let i=0;i<4;i++){const j=(i+1)%4;faces.push([[a[i],a[j],b[j],b[i]],color]);}
  }
  function ball(center,rx,ry,rz,color){
    const rings=(lod===0?[-.65,.65]:lod===1?[-.8,0,.8]:[-.85,-.35,.35,.85]).map(v=>Array.from({length:n},(_,i)=>p(center.x+Math.cos(i/n*Math.PI*2)*rx*Math.sqrt(1-v*v),center.y+Math.sin(i/n*Math.PI*2)*ry*Math.sqrt(1-v*v),center.z+rz*v)));
    faces.push([rings.at(-1),color],[rings[0].toReversed(),color]);
    for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const k=(i+1)%n;faces.push([[rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],color]);}
  }
  const hip=seated?2.05:3.05,sway=walking?0:Math.sin(phase)*.045;
  // Two segments per leg, with planted soles and a small lifted swing foot.
  for(const side of[-1,1]){
    const step=((actor.phase??0)/12+(side<0?.5:0))%1;
    const stride=walking?(step<.5?.95-step*3.8:-.95+(step-.5)*3.8):0;
    const lift=walking&&step>=.5?Math.sin((step-.5)*Math.PI*2)*.28:0;
    const pedal=pose==='cycle'?Math.sin(phase+(side<0?Math.PI:0))*.34:0;
    const foot=p(side*.34*wide,seated?1.12+pedal:stride,.2+lift+(pose==='cycle'?.8:0));
    const knee=p(side*.35*wide,seated?1.18:stride*.6+.15,seated?hip-.12:(hip+.24+lift)/2);
    tube(p(side*.33*wide,sway,hip),knee,.29*wide,.22,profile.trousers);
    tube(knee,add(foot,p(0,-.12,.15)),.22,.16,profile.trousers);
    box(foot.x,foot.y+.13,foot.z-.18,.48,.88,.29,'#37413f');
    if(lod>0)box(foot.x,foot.y+.15,foot.z-.18,.49,.9,.07,'#b4b5a9');
  }
  tube(p(0,sway,hip-.16),p(0,sway,hip+.55),.55*wide,.59*wide,profile.trousers);
  tube(p(0,sway,hip+.25),p(0,sway,hip+1.52),.55*wide,.76*wide,profile.shirt);
  tube(p(0,sway,hip+1.45),p(0,sway,hip+1.83),.2,.19,profile.skin);
  if(lod>0){
    box(0,.57+sway,hip+.64,.045,.04,.96,'#c7bdad');
    if(winter&&profile.portrait>3){box(-.13,.53+sway,hip+1.33,.27,.15,.23,'#d7c6a5');}
    if(profile.portrait<4)box(-.32,.62+sway,hip+1.09,.24,.055,.22,'#f3d9b8');
  }
  const headStart=faces.length,head=p(Math.sin(phase)*.035,sway,hip+2.32);
  ball(head,.43,.39,.56,profile.skin);
  // Hair volume, ears and facial landmarks remain legible without large heads.
  ball(add(head,p(0,-.07,.22)),.46,.39,.42,profile.hair);
  if(['bob','long','curl'].includes(profile.hairStyle)){
    for(const side of[-1,1])tube(add(head,p(side*.37,-.13,.18)),add(head,p(side*.42,-.19,profile.hairStyle==='long'?-.9:-.27)),.19,.15,profile.hair);
  }
  if(lod>0){
    for(const side of[-1,1]){
      ball(add(head,p(side*.43,0,-.01)),.1,.12,.17,profile.skin);
      box(head.x+side*.16,head.y+.358,head.z+.045,.12,.036,.055,'#2d3431');
      box(head.x+side*.16,head.y+.355,head.z+.17,.17,.035,.038,profile.hair);
      if(profile.accessory==='glasses')box(head.x+side*.17,head.y+.389,head.z+.015,.25,.04,.145,'#3b4541');
    }
    tube(add(head,p(0,.35,-.04)),add(head,p(0,.46,-.08)),.075,.055,profile.skin,4);
    box(head.x,head.y+.366,head.z-.22,.23,.036,.035,pose==='wave'||pose==='receive'?'#f0d9bd':'#8c6653');
    if(profile.accessory==='beard')tube(add(head,p(0,.025,-.43)),add(head,p(0,.03,-.21)),.3,.36,profile.hair);
  }
  if(profile.hairStyle==='cap'){
    tube(add(head,p(0,0,.26)),add(head,p(0,0,.56)),.47,.36,'#ea7b30');
    box(head.x,head.y+.35,head.z+.31,.88,.7,.07,'#ee8737');
  }
  const glance=Math.sin(phase)*.12;
  for(let i=headStart;i<faces.length;i++)faces[i][0]=faces[i][0].map(v=>p(head.x+(v.x-head.x)*Math.cos(glance)-(v.y-head.y)*Math.sin(glance),head.y+(v.x-head.x)*Math.sin(glance)+(v.y-head.y)*Math.cos(glance),v.z));
  for(const side of[-1,1]){
    const shoulder=p(side*.69*wide,sway,hip+1.38),swing=walking?-Math.sin(phase+(side<0?Math.PI:0))*.42:Math.sin(phase)*.04;
    let elbow=p(side*.83*wide,swing,hip+.59),hand=p(side*.85*wide,swing*1.35,hip-.1);
    if(pose==='wave'&&side===1){elbow=p(1.02,.08,hip+1.48);hand=p(1.1+Math.sin(phase)*.1,.03,hip+2.3);}
    if(pose==='receive'||(actor.bag&&(pose!=='wave'||side===-1))||pose==='read'||pose==='dine'){
      elbow=p(side*.68,.55,hip+.65);hand=p(side*.34,1.05,hip+.26);
    }
    if(pose==='dine'){elbow=p(side*.68,.55,hip+.98);hand=p(side*.34,1.05,hip+.9);}
    if(pose==='talk'&&side===1&&(actor.phase??0)<4){elbow=p(.91,.32,hip+.9);hand=p(.87,.64,hip+1.06);}
    if(pose==='cycle'){elbow=p(side*.56,1,hip+1.05);hand=p(side*.59,1.63,hip+.83);}
    tube(shoulder,elbow,.23,.19,profile.shirt);
    tube(elbow,hand,.18,.13,winter?profile.shirt:profile.skin);
    ball(hand,.15,.17,.2,profile.skin);
    if(lod===2)tube(add(hand,p(side*.13,0,0)),add(hand,p(side*.13,.12,-.12)),.055,.045,profile.skin,4);
  }
  if(actor.bag){
    box(0,1.15,hip-1.02,.93,.64,1.01,'#dc7941');box(0,1.15,hip-.08,.98,.69,.1,'#444a43');
    for(const x of[-.29,.29])tube(p(x,1.15,hip-.05),p(x,1.15,hip+.28),.035,.035,'#444a43',4);
    if(lod>0)faces.push([[p(.34,1.478,hip-.81),p(-.34,1.478,hip-.81),p(-.34,1.478,hip-.22),p(.34,1.478,hip-.22)],'#ffffff',carLogoFinish]);
    tube(p(-.29,1.15,hip+.28),p(.29,1.15,hip+.28),.035,.035,'#444a43',4);
  }
  if(pose==='read'){
    box(-.23,1.18,hip+.2,.44,.49,.055,'#efe0b9');box(.23,1.18,hip+.2,.44,.49,.055,'#d4c49e');
  }
  if(pose==='dine')box(0,1.3,hip+.94,.45,.45,.18,'#e1cba5');
  if(pose==='cycle'){
    for(const y of[-1.42,2.1]){
      const points=Array.from({length:12},(_,i)=>p(0,y+Math.cos(i/12*Math.PI*2)*1.12,1.2+Math.sin(i/12*Math.PI*2)*1.12));
      for(let i=0;i<12;i++)tube(points[i],points[(i+1)%12],.07,.07,'#3f4947',4);
    }
    for(const[a,b]of[[p(0,-1.42,1.15),p(0,0,2.48)],[p(0,0,2.48),p(0,2.1,1.15)],[p(0,-1.42,1.15),p(0,.5,1.2)],[p(0,.5,1.2),p(0,1.55,3.3)]])tube(a,b,.075,.075,'#527c77',4);
    tube(p(-.66,1.63,3.28),p(.66,1.63,3.28),.07,.07,'#394d4b',4);
  }
  const scaled=faces.map(([shape,color,...surface])=>[shape.map(v=>p(v.x,v.y,v.z*profile.height)),color,...surface]);
  // A small ground contact shadow, never an expensive per-person shadow map.
  scaled.unshift([Array.from({length:8},(_,i)=>p(Math.cos(i/8*Math.PI*2)*.92,Math.sin(i/8*Math.PI*2)*.65,.025)),'#23332c35']);
  if(cache.size>=NPC_CACHE_LIMIT)cache.delete(cache.keys().next().value);cache.set(key,scaled);return scaled;
}
