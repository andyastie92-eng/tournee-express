import { createRenderBudget } from '../public/render-budget.mjs';
import { communityStage,encounterFor,seasonFor } from '../public/living-world.mjs';
import { createCommunityScenery } from '../public/landes-life.mjs';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { createProgressStore, createPendingStore, PROGRESS_KEY } from '../public/progress-store.mjs';
import { pixelRatioFor } from '../public/game-settings.mjs';
import { nextObjective } from '../public/next-objective.mjs';
import { createApp } from '../worker/app.mjs';
import { home, MAP_VERSION, width, height } from '../public/map.mjs';
import { createOrderGenerator, initialOrders, deliveryTimes } from '../public/round.mjs';
import { createScenery } from '../public/map-3d.mjs';
import { createStreetLayout } from '../public/street-layout.mjs';
import { cameraLiftFor } from '../public/landes-scenery.mjs';
import { cityCamera } from '../public/map-live.mjs';
import { carFaces, carScaleAt } from '../public/courier-car.mjs';

const memory = () => { const data = new Map(); return { data, getItem: key => data.get(key) ?? null, setItem: (key,value) => data.set(key,value), removeItem: key => data.delete(key) }; };
const local = memory(), session = memory();
const original = { totalDelivered: 42, balance: 31, owned: ['forest','orange'], skin: 'orange', courier: 'sam', best: { free: 1200, daily: { '2026-12-01': 880 } }, days: { '2026-12-01': { delivered: 8, challenge: { id: 'deliver-7', delivered: 7 } } }, regulars: { christian: 3 }, badges: { plage: 5 }, driverGuideCompleted: 1 };
local.setItem(PROGRESS_KEY, JSON.stringify(original));
const store = createProgressStore(local);
let state = store.read();
assert.equal(state.totalDelivered,42); assert.equal(state.balance,31); assert.equal(state.best.daily['2026-12-01'],880);
store.write(state); local.setItem(PROGRESS_KEY, '{broken');
state = store.read(); assert.equal(state.balance,31); assert.equal(state.regulars.christian,3); assert.equal(state.badges.plage,5);
state.balance = 21; store.write(state); assert.equal(store.read().balance,21,'spending tokens must not be undone by the backup');
const failingPrimary = { getItem: local.getItem, setItem(key,value){ if (key===PROGRESS_KEY) throw Error('quota'); local.setItem(key,value); } };
state.totalDelivered++; createProgressStore(failingPrimary).write(state);
assert.equal(createProgressStore(local).read().totalDelivered,43,'a partial write must survive a new page');
let notice;
assert.equal(createProgressStore({getItem(){throw Error()},setItem(){throw Error()}}, value=>notice=value).write(state),false);
assert.equal(notice,'error');
const queue = createPendingStore(local,session);
const id='12345678-1234-1234-1234-123456789abc';
const payload={ roundId:id, deliveries:[{slot:1,at:0}] };
queue.write('account-a',[payload]);
assert.deepEqual(createPendingStore(local,memory()).read('account-a'),[payload],'pending credits survive closing the tab');
assert.deepEqual(queue.read('account-b'),[],'pending deliveries stay separated by account');
session.setItem('tournee-express-pending-reward',JSON.stringify([payload]));
assert.equal(queue.read('account-a',true).length,1);queue.write('account-a',[]);
assert.equal(queue.read('account-a',true).length,0);
for (const quality of ['auto','fluid','detail']) for (const [w,h] of [[320,720],[390,844],[844,390],[1920,1080]]) {
 const ratio=pixelRatioFor(quality,3,w,h);assert.ok(ratio>=.65&&ratio<=1.75);assert.ok(Number.isFinite(ratio));
}
assert.match(nextObjective({totalDelivered:4},0).text,/1 livraison/);
assert.match(nextObjective({totalDelivered:12},0).title,/Sam/);
const scenery=createScenery();assert.equal(scenery.facades.size,25);
assert.ok(scenery.objects.filter(o=>o.access).length===25);
for(const o of scenery.objects)assert.ok(Array.isArray(o.shadow)&&o.shadow.length>=3,'all static objects provide an overview shadow');
for(let stage=0;stage<=4;stage++)for(const o of createCommunityScenery(stage))for(const[face]of o.faces)for(const p of face)assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z));
assert.equal(communityStage(11),0);assert.equal(communityStage(12),1);assert.equal(communityStage(250),4);
assert.equal(seasonFor(new Date('2026-12-05T12:00:00Z')),'winter');assert.equal(seasonFor(new Date('2026-12-05T12:00:00Z'),'summer'),'summer');
assert.notEqual(encounterFor('christian',1).id,encounterFor('christian',3).id);
let adaptations=0;const budget=createRenderBudget(()=>adaptations++);for(let t=16;t<9000;t+=16)budget.sample(t,50,true);assert.ok(budget.scale<1&&adaptations>0);const manual=createRenderBudget();for(let t=16;t<9000;t+=16)manual.sample(t,50,false);assert.equal(manual.scale,1);
const roads=createStreetLayout(scenery.objects);
for(const feature of roads.features) for(const [points] of feature.faces) for(const point of points) assert.ok(Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z));
// A narrow roof between old sampling points must still clear the follow camera.
const roof={footprint:[{x:48,y:-4},{x:52,y:-4},{x:52,y:4},{x:48,y:4}],height:20};
assert.ok(cameraLiftFor([0,0,27],{x:100,y:0},[roof])>10);
assert.equal(cameraLiftFor([0,0,60],{x:100,y:0},[roof]),0);
assert.equal(cameraLiftFor([0,30,27],{x:100,y:30},[roof]),0);
for(const aspect of [.45,1.6,4.3,8]){
 const camera=cityCamera(0,{x:home.x+19,y:home.y},1,aspect,0);
 const car=camera.project(home,1);
 assert.ok(car.x>0&&car.x<width&&car.y>0&&car.y<height,'the follow car stays framed in portrait and short landscape');
}
const carSides=carFaces('#e87943').flatMap(([points])=>points.map(p=>p.y));
for(const zoom of [.29,.53,1])assert.ok((Math.max(...carSides)-Math.min(...carSides))*carScaleAt(zoom)<8.2,'a car fits even the narrow access roads at each 3D zoom');
for(const road of roads.roads){
 const pavement=roads.features.find(f=>f.center.x===road.curve.point(.5).x&&f.center.y===road.curve.point(.5).y).pavement;
 const first=pavement[0][0],last=pavement.findLast(([p])=>p.length===4&&p[0].z===.045)[0];
 assert.ok(Math.hypot((first[0].x+first[3].x)/2-road.a.x,(first[0].y+first[3].y)/2-road.a.y)<.01,'asphalt starts at the intersection');
 assert.ok(Math.hypot((last[1].x+last[2].x)/2-road.b.x,(last[1].y+last[2].y)/2-road.b.y)<.01,'asphalt reaches the next intersection');
}
console.log('OK · sauvegarde ancienne, copie de secours, écriture partielle, reprise des crédits, séparation des comptes, objectifs, résolution et géométrie');

const db = new DatabaseSync(':memory:');
for(const name of (await readdir('drizzle')).filter(n=>n.endsWith('.sql')).sort()) db.exec(await readFile(`drizzle/${name}`,'utf8'));
const D1 = {
 prepare(sql) {
  return { bind(...values) {
   return { first: async () => db.prepare(sql).get(...values) ?? null,
    run: async () => ({ meta: { changes: db.prepare(sql).run(...values).changes } }) };
  } };
 },
 async batch(statements) {
  db.exec('BEGIN');
  try { const results=[]; for (const statement of statements) results.push(await statement.run()); db.exec('COMMIT'); return results; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
 }
};
const app=createApp({});const env={DB:D1,SPEED_FOOD_ADMIN_EMAIL:'admin@test.invalid'};const realNow=Date.now;let clock=realNow();Date.now=()=>clock;
async function call(path,input,player='test-player',extra={}){const headers={'oai-authenticated-user-id':player,...extra};if(input!==undefined)headers['content-type']='application/json';const response=await app.fetch(new Request('https://game.test'+path,{method:input===undefined?'GET':'POST',headers,body:input===undefined?undefined:JSON.stringify(input)}),env);return{status:response.status,data:await response.json()};}
try {
 const welcome=await call('/api/rewards/welcome',{});assert.equal(welcome.status,200);assert.equal(welcome.data.credits,0);assert.match(welcome.data.accountKey,/^[a-f0-9]{64}$/);
 assert.notEqual((await call('/api/rewards/welcome',{},'other-player')).data.accountKey,welcome.data.accountKey);
 const start=await call('/api/rewards/round',{mode:'free',total:0,remaining:12,courier:'alex',mapVersion:MAP_VERSION,regulars:3,grouped:true,local:true,counter:true,matchingMeals:true,longerDeadlines:true});assert.equal(start.status,200);
 const orders=initialOrders(createOrderGenerator(start.data.seed),0,12);const first=orders[0];const timing=deliveryTimes(home,first,0,1);clock+=timing.end+1;
 const input={roundId:start.data.id,deliveries:[{slot:first.slot,at:0}]};
 const paid=await call('/api/rewards/deliveries',input);assert.equal(paid.status,200);assert.equal(paid.data.credits,200);
 const repeated=await call('/api/rewards/deliveries',input);assert.equal(repeated.status,200);assert.equal(repeated.data.credits,200);
 const stats=await call('/api/stats?sort=ratio');assert.equal(stats.data.personal.deliveries,1);assert.equal(stats.data.personal.positive,1);assert.equal(stats.data.personal.ratio,stats.data.personal.coins);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM reward_earnings').get().n,1);
 assert.equal(db.prepare('SELECT COUNT(*) AS n FROM stats_deliveries').get().n,1);
 assert.equal((await call('/api/rewards/deliveries',input,'other-player')).status,410);
 assert.equal((await call('/api/rewards/round',{mode:'free',total:0,remaining:12,courier:'alex'},'test-player',{'sec-fetch-site':'cross-site'})).status,403);
 assert.equal((await call('/api/rewards',undefined,'')).status,401);
 await call('/api/stats',{nickname:'Pilote test'});
 assert.equal((await call('/api/stats?sort=ratio')).data.leaders[0].mine,1);
 await call('/api/stats',{nickname:null});assert.equal((await call('/api/stats')).data.leaders.length,0);
 // The daily cap still prevents extra discount credit, while keeping validated statistics.
 clock+=2000;
 db.prepare('INSERT INTO reward_earnings(player,day,round_id,seq,credits) SELECT ?,day,?,value,200 FROM reward_earnings,json_each(?) LIMIT 11').run('test-player','quota-fixture',JSON.stringify(Array.from({length:11},(_,i)=>i)));
 const again=await call('/api/rewards/round',{mode:'free',total:1,remaining:1,courier:'alex',mapVersion:MAP_VERSION,regulars:3,grouped:true,local:true,matchingMeals:true,longerDeadlines:true});
 const order=initialOrders(createOrderGenerator(again.data.seed),1,1)[0];const time=deliveryTimes(home,order,0,1);clock+=time.end+1;
 const capped=await call('/api/rewards/deliveries',{roundId:again.data.id,deliveries:[{slot:order.slot,at:0}]});assert.equal(capped.status,200);assert.equal(capped.data.deliveryCredits[0],null);assert.equal(capped.data.credits,2400);
 // The collective accepts only server-validated future rounds, once per delivery.
 assert.equal((await call('/api/community',undefined,'')).status,401);
 await call('/api/rewards/welcome',{},'community-player');
 const join=await call('/api/community/participation',{active:true},'community-player');assert.equal(join.data.total,0);
 clock+=10;
 const c=await call('/api/rewards/round',{mode:'free',total:0,remaining:12,courier:'alex',mapVersion:MAP_VERSION,regulars:3,grouped:true,local:true,matchingMeals:true,longerDeadlines:true},'community-player');
 const item=initialOrders(createOrderGenerator(c.data.seed),0,12)[0];const duration=deliveryTimes(home,item,0,1);clock+=duration.end+1;
 const trace={roundId:c.data.id,deliveries:[{slot:item.slot,at:0}]};
 assert.equal((await call('/api/rewards/deliveries',trace,'community-player')).status,200);
 const collective=await call('/api/community',undefined,'community-player');assert.equal(collective.data.total,1);assert.equal(collective.data.mine,1);
 await call('/api/rewards/deliveries',trace,'community-player');assert.equal((await call('/api/community',undefined,'community-player')).data.total,1);
 assert.equal((await call('/api/community',undefined,'other-player')).data.mine,0);
 await call('/api/community/participation',{active:false},'community-player');assert.equal((await call('/api/community',undefined,'community-player')).data.total,1);
 assert.equal((await call('/api/community/participation',{active:'yes'})).status,400);
 assert.equal((await call('/api/community/event',{kind:'fake'})).status,400);
 await call('/api/community/event',{kind:'postcard_open'});await call('/api/community/event',{kind:'postcard_open'});
 assert.equal(db.prepare("SELECT COUNT(*) AS n FROM community_events WHERE kind='postcard_open'").get().n,1);
 assert.equal((await call('/api/community/event',{kind:'visit'},'test-player',{'sec-fetch-site':'cross-site'})).status,403);
 assert.equal((await call('/api/community/admin')).status,403);
 assert.equal((await call('/api/community/feedback',{category:'idea',message:'Une idée de test.'})).status,200);
 assert.equal((await call('/api/community/feedback',{category:'idea',message:'x'.repeat(601)})).status,400);
 const dash=await call('/api/community/admin',undefined,'owner',{'oai-authenticated-user-email':'admin@test.invalid'});assert.equal(dash.status,200);assert.ok(dash.data.feedback.length===1);
 console.log('OK · collectif volontaire, contributions validées sans doublon, retrait, isolation, événements bornés, retours privés et accès administrateur');
 console.log('OK · API réelle avec base SQLite : +200 crédits, répétition sans doublon, statistiques, ratio, classement volontaire, isolation et quota de 12');
} finally {Date.now=realNow;db.close();}
