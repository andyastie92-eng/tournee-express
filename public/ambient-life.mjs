import {width,height} from './map.mjs';
export function paintAmbientLife(canvas,project,{enabled=true,detail=1,reduced=false}={}){
 const ctx=canvas.getContext('2d');ctx.clearRect(0,0,width,height);if(!enabled||detail===0||reduced||document.hidden)return;
 const time=performance.now()/1000;
 ctx.strokeStyle='#4b6061';ctx.lineWidth=1.5;
 for(let i=0;i<3;i++){const p=project({x:130+Math.sin(time*.023+i)*48,y:210+i*19},43+i*3);if(p.visible===false||p.x<0||p.x>width||p.y<0||p.y>height)continue;const wing=2+Math.sin(time*2.7+i)*2;ctx.beginPath();ctx.moveTo(p.x-5,p.y-wing);ctx.quadraticCurveTo(p.x-2,p.y-2,p.x,p.y);ctx.quadraticCurveTo(p.x+2,p.y-2,p.x+5,p.y-wing);ctx.stroke();}
}
