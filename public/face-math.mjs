const normals=new WeakMap();
// Reuse local face planes before allocating projected vertices. Most scenery
// faces and animation poses live for many frames.
export function facePlane(face){
  if(normals.has(face))return normals.get(face);
  const shape=face[0];let x=0,y=0,z=0;
  for(let i=0;i<shape.length;i++){
    const a=shape[i],b=shape[(i+1)%shape.length],az=a.z??0,bz=b.z??0;
    x+=(a.y-b.y)*(az+bz);y+=(az-bz)*(a.x+b.x);z+=(a.x-b.x)*(a.y+b.y);
  }
  const length=Math.hypot(x,y,z),first=shape[0];
  const result={x:length?x/length:0,y:length?y/length:0,z:length?z/length:0,length};
  result.offset=result.x*first.x+result.y*first.y+result.z*(first.z??0);
  normals.set(face,result);return result;
}
export function frontFacing(plane,eye){return plane.length<1e-8||plane.x*eye[0]+plane.y*eye[1]+plane.z*eye[2]-plane.offset>-.00001;}

export function smoothCarHeading(current,target,elapsed,reduced=false){
  if(current===undefined||reduced||elapsed>400)return target;
  const turn=((target-current)%360+540)%360-180;
  return current+turn*(1-Math.exp(-Math.max(0,elapsed)/65));
}
