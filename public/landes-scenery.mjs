const rect = (x, y, w, d, z) => [{x,y,z},{x:x+w,y,z},{x:x+w,y:y+d,z},{x,y:y+d,z}];
const prism = (shape, bottom, top, color, finish) => {
  const low = shape.map(p=>({...p,z:bottom})), high=shape.map(p=>({...p,z:top}));
  return [[high,color,finish],...low.map((p,i)=>[[p,low[(i+1)%low.length],high[(i+1)%low.length],high[i]],color,finish])];
};
export const scenicSigns = ['PLAGE', 'BOURG', 'PARENTIS', 'LAC'];

export function landesStyle({x,y}) { return x < 330 ? 'coast' : x > 750 ? 'parentis' : y < 235 ? 'lake' : 'bourg'; }
export function scenerySeed(x,y) { return Math.abs(Math.round(x*37+y*71)) % 997; }
export function cameraObstacles(objects){return objects.filter(o=>o.footprint||o.canopy).map(o=>o.canopy?{center:o.center,canopy:o.canopy}:{footprint:o.footprint,height:Math.max(...o.faces.flatMap(([p])=>p.map(v=>v.z??0)))});}
export function cameraLiftFor(eye, car, obstacles) {
  let required=0;
  const dx=car.x-eye[0],dy=car.y-eye[1];
  for(const object of obstacles ?? []){
    if(object.canopy){
      const {radius,height}=object.canopy,ox=object.center.x-eye[0],oy=object.center.y-eye[1],length=dx*dx+dy*dy;
      if(length<.01)continue;
      const t=(ox*dx+oy*dy)/length;if(t<0||t>.9)continue;
      const distance2=(ox-dx*t)**2+(oy-dy*t)**2,z=eye[2]+(4.5-eye[2])*t;
      if(distance2<radius*radius&&z>height-radius*.55&&z<height+radius*.7){const far=Math.min(.92,t+Math.sqrt(radius*radius-distance2)/Math.sqrt(length));required=Math.max(required,(height+radius*.7+2-4.5*far)/(1-far)-eye[2]);}
      continue;
    }

    const crossings=[],polygon=object.footprint;
    let eyeInside=false;
    for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
      const a=polygon[j],b=polygon[i],ex=b.x-a.x,ey=b.y-a.y;
      if((a.y>eye[1])!==(b.y>eye[1])&&eye[0]<(b.x-a.x)*(eye[1]-a.y)/(b.y-a.y)+a.x)eyeInside=!eyeInside;
      const determinant=dx*ey-dy*ex;
      if(Math.abs(determinant)<1e-8)continue;
      const ax=a.x-eye[0],ay=a.y-eye[1];
      const t=(ax*ey-ay*ex)/determinant,u=(ax*dy-ay*dx)/determinant;
      if(t>=0&&t<.94&&u>=0&&u<=1)crossings.push(t);
    }
    if(eyeInside)crossings.push(0);
    for(const t of crossings){
      required=Math.max(required,(object.height+2.6-4.5*t)/(1-t)-eye[2]);
    }
  }
  return Math.max(0,Math.min(35,required));
}
export function architectureColors(point, fallback, shop) {
  if(shop)return fallback;
  const style=landesStyle(point),seed=scenerySeed(point.x,point.y);
  const palettes={
    coast:[['#eee8d8','#e3dac7','#c3bdaf','#bc8463','#93624a'],['#e1ddc9','#ccc9b6','#adaf9d','#a8795c','#826049']],
    lake:[['#e0dfce','#cccdbb','#a8b19e','#a27455','#795a43'],['#d7c6a9','#c8b596','#a69c80','#987458','#725841']],
    bourg:[['#e8dcc5','#d7c6aa','#b7aa92','#a66e50','#82523f'],['#dedad0','#c8c3b6','#a4a89e','#8d7867','#6c6054']],
    parentis:[['#e7d5b9','#d5bda0','#b79c84','#a85f48','#814737'],['#e5ddcb','#d1c6b0','#aba792','#9d6d50','#76513d']],
  };
  return palettes[style][seed%2];
}

export function gardenDressing(x,y,w,d,style) {
  const faces=[],front=y+d,gate=x+w/2;
  const color=style==='coast'?'#d4d0bd':style==='lake'?'#8b8064':'#798578';
  const line=(a,b)=>{
    const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
    for(const z of [.72,1.62]) faces.push([[{...a,z},{...b,z},{x:b.x,y:b.y,z:z+.17},{x:a.x,y:a.y,z:z+.17}],color,'wood']);
    const count=Math.max(1,Math.ceil(length/2.5));
    for(let i=0;i<=count;i++){
      const px=a.x+dx*i/count,py=a.y+dy*i/count;
      faces.push(...prism(rect(px-.11,py-.11,.22,.22),0,1.95,color,'wood'));
    }
  };
  const left=x-1.1,right=x+w+1.1,edge=front+6.6;
  for(const [a,b] of [[{x:left,y:front-.7},{x:left,y:edge}],[{x:right,y:front-.7},{x:right,y:edge}],
    [{x:left,y:edge},{x:gate-1.4,y:edge}],[{x:gate+1.4,y:edge},{x:right,y:edge}]]) line(a,b);
  // Two low planters and a door step are visible from the street without filling the garden.
  for(const px of [x+1.3,x+w-2.7]){
    faces.push(...prism(rect(px,front+.7,1.4,1.1),.05,.72,'#a48c6a','stone'));
    faces.push(...prism(rect(px+.13,front+.8,1.14,.86),.72,1.25,style==='coast'?'#748269':'#617355','leaves'));
    if(scenerySeed(px,y)%3===0)faces.push([rect(px+.35,front+1.02,.58,.44,1.28),'#beaa8d']);
  }
  faces.push([rect(gate-1.25,front+.15,2.5,5.9,.13),style==='coast'?'#baa280':style==='parentis'?'#bfa58b':'#b8b7a5',style==='coast'?'wood':'stone']);
  return faces;
}
