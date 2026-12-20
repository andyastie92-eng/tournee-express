import assert from 'node:assert/strict';
import {createSouvenirStore,souvenirPlaces,souvenirRegion,orderVignette} from '../public/scenic-journey.mjs';
import {facePlane,frontFacing,smoothCarHeading} from '../public/face-math.mjs';
import {createScenery} from '../public/map-3d.mjs';
import {cityCamera} from '../public/map-live.mjs';
import {destinations} from '../public/map.mjs';
const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)},store=createSouvenirStore(storage);
store.account('one');
for(const place of souvenirPlaces){const point=destinations.find(d=>souvenirRegion(d)===place.id);assert.ok(point,`${place.id} is reachable`);const before=structuredClone(point);assert.ok(store.remember(point).fresh);assert.deepEqual(point,before,'decorative collection never mutates delivery data');assert.ok(!store.remember(point).fresh);}
assert.equal(Object.keys(store.entries).length,5);
store.account('two');assert.deepEqual(store.entries,{},'souvenirs are isolated by account');store.account('one');assert.equal(Object.keys(store.entries).length,5,'collection survives reload');
const blocked=createSouvenirStore({getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}});blocked.account('one');assert.equal(blocked.remember(destinations[0]).saved,false);assert.equal(blocked.remember(destinations[0]).fresh,false,'blocked storage still retains this session');
const full=createSouvenirStore({getItem(){return '{}'},setItem(){throw Error('quota')}});full.account('one');full.remember(destinations[0]);assert.equal(full.remember(destinations[0]).fresh,false,'a full quota retains unsaved souvenirs within this session');
for(const destination of destinations){const order={destination,slot:1},copy=structuredClone(order);assert.ok(orderVignette(order).length>5);assert.deepEqual(order,copy);}
assert.ok(Math.abs(smoothCarHeading(359,1,16)-359)<1,'heading takes the shortest turn');assert.equal(smoothCarHeading(90,180,16,true),180);
const face=[[{x:0,y:0,z:0},{x:1,y:0,z:0},{x:1,y:1,z:0},{x:0,y:1,z:0}],'#fff'];assert.ok(frontFacing(facePlane(face),[0,0,3]));assert.ok(!frontFacing(facePlane(face),[0,0,-3]));assert.equal(facePlane(face),facePlane(face),'immutable face planes are reused');
let compared=0,mismatches=0;
for(const focus of[{x:200,y:250},{x:552,y:402},{x:798,y:487}])for(const zoom of[.35,.7,1]){
 const camera=cityCamera(0,focus,zoom,1.6,-40);
 for(const object of createScenery().objects)for(const model of[object.faces,object.details??[]])for(const face of model){
  const points=face[0].map(p=>camera.project(p));if(points.some(p=>p.visible===false))continue;let area=0;for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];area+=a.x*b.y-b.x*a.y;}if(Math.abs(area)<2)continue;
  compared++;if((area>0)!==frontFacing(facePlane(face),camera.eye))mismatches++;
 }
}
assert.ok(mismatches/compared<.003,`face culling preserves projected silhouettes (${mismatches}/${compared})`);
console.log('OK · cinq souvenirs, conservation des commandes, reprise et isolation, stockage refusé, angles courts et faces visibles');
