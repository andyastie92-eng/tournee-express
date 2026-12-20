import assert from 'node:assert/strict';
import { createScenery } from '../public/map-3d.mjs';
import { destinations,home,getRoads } from '../public/map.mjs';
import { cityCamera } from '../public/map-live.mjs';
import { createNpcLife,insideFootprint,npcOccluded } from '../public/npc-life.mjs';
import { npcFaces,npcProfiles } from '../public/npc-models.mjs';
import { portraitIndex } from '../public/characters.mjs';
import { encounterFor } from '../public/living-world.mjs';

const scenery=createScenery(),life=createNpcLife(scenery);
assert.equal(npcProfiles.length,16);
for(let profile=0;profile<16;profile++)for(const pose of['idle','walk','wave','receive','read','dine','cycle'])for(const lod of[0,1,2])for(let phase=0;phase<12;phase++){
 const model=npcFaces({profile,pose,lod,phase,bag:pose==='receive'});
 assert.ok(model.every(([shape])=>shape.length>=3&&shape.every(p=>Number.isFinite(p.x+p.y+p.z)&&p.z>=0)),`${profile}/${pose}/${phase}: finite geometry, no body below the ground`);
}
assert.ok(npcFaces({profile:3,lod:0}).length<npcFaces({profile:3,lod:1}).length);
assert.ok(npcFaces({profile:3,lod:1}).length<npcFaces({profile:3,lod:2}).length);
const buildings=scenery.objects.filter(o=>o.footprint);
assert.ok(life.ambience.some(a=>a.pose==='cycle')&&life.ambience.some(a=>a.pose==='read')&&life.ambience.some(a=>a.pose==='dine'));
for(const a of life.ambience)for(let i=0;i<30;i++){
 const point=a.to?{x:a.at.x+(a.to.x-a.at.x)*i/29,y:a.at.y+(a.to.y-a.at.y)*i/29}:a.at;
 assert.ok(buildings.every(b=>!insideFootprint(point,b.footprint)),`${a.id}: clear footpath`);
}
const destination=destinations[0],address=scenery.facades.get(destination),order={destination,regular:{id:'christian'},slot:0},car={...destination,angle:0};
const camera=cityCamera(0,address,1,1.5,20);
for(const detail of[0,1,2]){
 const limits=[4,8,12],frame=life.frame(camera,car,[order],{time:1000,detail});assert.ok(frame.length<=limits[detail]);
 const client=frame.find(a=>a.profile===portraitIndex(order));assert.ok(client);assert.equal(client.x,address.x);assert.equal(client.y,address.y);
}
const reducedA=life.frame(camera,car,[order],{time:1000,reduced:true}),reducedB=life.frame(camera,car,[order],{time:9000,reduced:true});assert.deepEqual(reducedA,reducedB,'reduced motion freezes people instead of removing them');
assert.equal(life.frame(cityCamera(0,home,0,1.5),car,[order],{time:0}).length,0,'no invisible people drawn in overview');
life.deliver(order,car,'andy',0);
const take=life.frame(camera,car,[],{time:200});let received=false,contactChecked=false;for(let time=500;time<20000;time+=250){const actors=life.frame(camera,car,[],{time});if(actors.some(a=>a.profile===4&&a.bag))received=true;assert.ok(actors.filter(a=>a.bag).length<=1,'one bag through the complete sequence');const courier=actors.find(a=>a.profile===3),client=actors.find(a=>a.profile===4);if(courier?.pose==='receive'&&client&&Math.hypot(courier.x-client.x,courier.y-client.y)<2.3){const hands=a=>({x:a.x-Math.sin(a.turn)*1.05,y:a.y+Math.cos(a.turn)*1.05}),a=hands(courier),b=hands(client);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.3,'hands meet at the parcel instead of crossing the torso');contactChecked=true;}}
assert.ok(take.some(a=>a.profile===3&&a.bag),'courier carries the parcel before contact');
assert.ok(received,'recipient holds the parcel after contact');
assert.ok(contactChecked,'handoff reaches the contact pose');
assert.ok(!take.some(a=>a.profile===4&&a.bag),'one owner of the bag at each phase');
life.reset();assert.ok(!life.frame(camera,car,[],{time:201}).some(a=>a.profile===3),'round reset clears the handoff');
const allVisible={zoom:1,project:()=>({x:460,y:280,depth:50,visible:true})};let animated=0;
for(const destination of destinations)for(const angle of[0,90,180,270]){
 const parked={...destination,angle};life.deliver({destination,slot:0,regular:{id:'christian'}},parked,'andy',0);let found=false;
 for(let time=0;time<18000;time+=250)for(const actor of life.frame(allVisible,parked,[],{time}))if(actor.profile===3){found=true;assert.ok(buildings.every(b=>!insideFootprint(actor,b.footprint)),'courier never crosses a building');const theta=angle*Math.PI/180,dx=actor.x-parked.x,dy=actor.y-parked.y;assert.ok(Math.abs(dx*Math.cos(theta)+dy*Math.sin(theta))>=6.7||Math.abs(-dx*Math.sin(theta)+dy*Math.cos(theta))>=3.7,'courier goes around the parked car');}
 if(found)animated++;life.reset();
}
assert.equal(animated,destinations.length*4,'each address supports the handoff at four approach angles');
assert.ok(npcOccluded({x:10,y:0},{eye:[0,0,4]},[{footprint:[{x:4,y:-2},{x:6,y:-2},{x:6,y:2},{x:4,y:2}],height:8}]),'cached backdrop cannot expose a person through a wall');
for(const id of['christian','lou','laurie','mireille','alex','jeremy']){
 assert.equal(encounterFor(id,1).id,`${id}:0`);assert.equal(encounterFor(id,3).id,`${id}:1`);
 assert.equal(encounterFor(id,7).id,`${id}:3`);assert.equal(encounterFor(id,7).answers.length,2);
}
console.log('OK · 16 portraits, 3 niveaux de détail, 7 poses, sols, accès, budgets, réduction des mouvements, remise sans double sac, occlusion et rencontres compatibles');
