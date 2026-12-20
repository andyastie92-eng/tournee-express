import { communityStage, communityMilestones } from '../public/living-world.mjs';
import { recoverDeliveryStats } from './stats.mjs';
const kinds=new Set(['visit','community_open','encounter_open','encounter_reply','postcard_open','postcard_shared','postcard_downloaded','friend_open','speedfood_click','feedback_open','invite_open']);
const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const dayFor=now=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
async function sync(db,now){
 await db.prepare(`INSERT OR IGNORE INTO community_contributions(round_id,seq,player,created_at)
 SELECT d.round_id,d.seq,d.player,? FROM stats_deliveries d
 JOIN community_members m ON m.player=d.player AND m.active=1
 JOIN reward_rounds r ON r.id=d.round_id AND r.player=d.player
 WHERE r.started_at>=m.joined_at`).bind(now).run();
}
async function state(db,player,admin){
 const row=await db.prepare(`SELECT
 (SELECT COUNT(*) FROM community_contributions) AS total,
 (SELECT COUNT(*) FROM community_contributions WHERE player=?) AS mine,
 (SELECT COUNT(*) FROM community_members WHERE active=1) AS participants,
 (SELECT active FROM community_members WHERE player=?) AS participating`).bind(player,player).first();
 const stage=communityStage(row.total);return {...row,participating:!!row.participating,stage,next:communityMilestones[stage]??null,admin};
}
async function dashboard(db){
 const [events,deliveries,invites,feedback]=await Promise.all([
 db.prepare(`SELECT json_group_array(json_object('kind',kind,'players',players,'days',days)) AS rows FROM
 (SELECT kind,COUNT(DISTINCT player) AS players,COUNT(*) AS days FROM community_events
 WHERE day>=? GROUP BY kind)`).bind(dayFor(Date.now()-29*86400000)).first(),
 db.prepare(`WITH firsts AS (SELECT d.player,MIN(r.started_at) AS first_at,COUNT(DISTINCT strftime('%Y-%m-%d',r.started_at/1000,'unixepoch')) AS days
 FROM stats_deliveries d JOIN reward_rounds r ON r.id=d.round_id GROUP BY d.player)
 SELECT COUNT(*) AS firstDeliveries,SUM(CASE WHEN days>1 THEN 1 ELSE 0 END) AS returningPlayers FROM firsts`).bind().first(),
 db.prepare(`SELECT COUNT(*) AS validated FROM reward_invites WHERE credited_at IS NOT NULL`).bind().first(),
 db.prepare(`SELECT json_group_array(json_object('category',category,'message',message,'created_at',created_at)) AS rows FROM
 (SELECT category,message,created_at FROM community_feedback ORDER BY created_at DESC LIMIT 20)`).bind().first(),
 ]);
 return{events:JSON.parse(events.rows||'[]'),deliveries,invites:invites.validated,feedback:JSON.parse(feedback.rows||'[]')};
}
export async function communityAPI(request,env){
 const player=request.headers.get('oai-authenticated-user-id');if(!player)return json({message:'Connecte-toi pour retrouver la communauté.'},401);
 const db=env.DB;if(!db)return json({message:'La communauté est momentanément indisponible.'},503);
 const admin=Boolean(env.SPEED_FOOD_ADMIN_EMAIL&&request.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()===env.SPEED_FOOD_ADMIN_EMAIL.trim().toLowerCase());
 const path=new URL(request.url).pathname,now=Date.now();
 if(request.method==='GET'){
  if(path==='/api/community/admin')return admin?json(await dashboard(db)):json({message:'Accès réservé à Andy.'},403);
  if(path!=='/api/community')return json({message:'Page inconnue.'},404);
  await recoverDeliveryStats(db,player);await sync(db,now);return json(await state(db,player,admin));
 }
 if(request.method!=='POST')return json({message:'Action indisponible.'},405);
 if(request.headers.get('sec-fetch-site')==='cross-site'||!request.headers.get('content-type')?.startsWith('application/json'))return json({message:'Requête non autorisée.'},403);
 const raw=await request.text();if(raw.length>4096)return json({message:'Message trop long.'},413);
 let input;try{input=JSON.parse(raw);}catch{return json({message:'Requête invalide.'},400);}if(!input||typeof input!=='object')return json({message:'Requête invalide.'},400);
 if(path==='/api/community/participation'){
  if(typeof input.active!=='boolean')return json({message:'Choix invalide.'},400);
  await sync(db,now);
  await db.prepare(`INSERT INTO community_members(player,joined_at,active) VALUES(?,?,?)
   ON CONFLICT(player) DO UPDATE SET joined_at=CASE WHEN community_members.active=0 AND excluded.active=1 THEN excluded.joined_at ELSE community_members.joined_at END,active=excluded.active`).bind(player,now,Number(input.active)).run();
  return json(await state(db,player,admin));
 }
 if(path==='/api/community/event'){
  if(!kinds.has(input.kind))return json({message:'Indicateur inconnu.'},400);
  await db.prepare('INSERT OR IGNORE INTO community_events(player,day,kind) VALUES(?,?,?)').bind(player,dayFor(now),input.kind).run();return json({ok:true});
 }
 if(path==='/api/community/feedback'){
  const message=typeof input.message==='string'?input.message.normalize('NFKC').trim():'';
  if(!['idea','bug','thanks'].includes(input.category)||message.length<5||message.length>600)return json({message:'Écris entre 5 et 600 caractères.'},400);
  const result=await db.prepare(`INSERT INTO community_feedback(id,player,day,category,message,created_at)
   SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM community_feedback WHERE player=? AND day=?)<3`).bind(crypto.randomUUID(),player,dayFor(now),input.category,message,now,player,dayFor(now)).run();
  return result.meta.changes?json({ok:true}):json({message:'Merci pour tes retours. Tu pourras en envoyer d’autres demain.'},429);
 }
 return json({message:'Action inconnue.'},404);
}
