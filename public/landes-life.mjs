import { sceneSeason,seasons } from './living-world.mjs';
import { dunePositions } from './coast.mjs';
const rect=(x,y,w,d,z=0)=>[{x,y,z},{x:x+w,y,z},{x:x+w,y:y+d,z},{x,y:y+d,z}];
const box=(x,y,w,d,b,t,color,finish)=>{const a=rect(x,y,w,d,b),c=rect(x,y,w,d,t);return[[c,color,finish],...a.map((v,i)=>[[v,a[(i+1)%4],c[(i+1)%4],c[i]],color,finish])];};
export function createCoastalRelief(clear,height){
 return dunePositions(height).filter(p=>clear(p,10)).map((p,i)=>{
  const peak=1.5+(i%3)*.2;
  const rings=[1,.82,.52,.12].map((r,level)=>Array.from({length:16},(_,j)=>({x:p.x+Math.cos(j*Math.PI/8)*6.5*r,y:p.y+Math.sin(j*Math.PI/8)*10*r,z:level===0?.04:peak*(1-r*r)})));
  const ring=rings[0],faces=[];
  for(let level=0;level<3;level++)for(let j=0;j<16;j++)faces.push([[rings[level][j],rings[level][(j+1)%16],rings[level+1][(j+1)%16],rings[level+1][j]],seasons[sceneSeason].sand,'sand']);
  faces.push([rings.at(-1),seasons[sceneSeason].sand,'sand']);
  for(let j=0;j<5;j++){const x=p.x+(j-2)*.7,y=p.y+Math.sin(j)*1.7;faces.push([[{x:x-.12,y,z:peak},{x:x+.18,y,z:peak},{x:x+.55,y,z:peak+1.1}],'#909776','leaves']);}
  return{center:p,faces,clearance:7,planShadow:false,shadow:ring.map(v=>({x:v.x+1,y:v.y+1}))};
 });
}
export function createCommunityScenery(stage){
 const result=[];
 for(const c of [{x:650,y:307},{x:798,y:487},{x:158,y:254}]){
  const faces=[];
  if(stage>=1)for(const [dx,dy]of[[-10,-8],[9,8],[-9,9]]){
   faces.push(...box(c.x+dx,c.y+dy,2.4,1.9,0,1.2,'#9b795a','wood'),...box(c.x+dx+.2,c.y+dy+.2,2,1.5,1.2,2.05,'#63785b','leaves'));
   faces.push([rect(c.x+dx+.6,c.y+dy+.4,1.2,.9,2.1),seasons[sceneSeason].flowers]);
  }
  if(stage>=2){for(const x of[c.x-12,c.x+12])faces.push(...box(x,c.y-8,.3,.3,0,8,'#725e49','wood'));
   for(let j=0;j<9;j++){const x=c.x-12+j*3,z=7.6-Math.sin(j/8*Math.PI)*1.2;faces.push([[{x,y:c.y-8,z},{x:x+2,y:c.y-8,z},{x:x+1,y:c.y-8,z:z-1.6}],['#d39b6c','#78a79b','#d5ca99'][j%3]]);}
  }
  if(stage>=3){faces.push(...box(c.x-8,c.y+10,16,.45,0,6,'#d7c6a9','plaster'));
   for(let j=0;j<5;j++){const x=c.x-6+j*2.7;faces.push([[{x:x-1.2,y:c.y+10.48,z:1.2},{x:x+1.2,y:c.y+10.48,z:1.2},{x,y:c.y+10.48,z:4.7}],'#58745b']);}
  }
  if(stage>=4)for(const dx of[-5,5]){faces.push(...box(c.x+dx-2,c.y-1,4,2.5,2,2.3,'#9f815b','wood'),...box(c.x+dx-.2,c.y-.2,.4,.4,0,2,'#685c4b','metal'));
   const cap=Array.from({length:8},(_,j)=>({x:c.x+dx+Math.cos(j*Math.PI/4)*4,y:c.y+Math.sin(j*Math.PI/4)*4,z:6.5}));
   faces.push(...cap.map((v,j)=>[[v,cap[(j+1)%8],{x:c.x+dx,y:c.y,z:8}],j%2?'#e1cda8':'#62877e']));faces.push(...box(c.x+dx-.1,c.y-.1,.2,.2,0,7,'#907759','wood'));
  }
  if(faces.length)result.push({center:c,faces});
 }
 return result;
}
