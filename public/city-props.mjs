const rect = (x, y, w, d, z) => [{x,y,z},{x:x+w,y,z},{x:x+w,y:y+d,z},{x,y:y+d,z}];
function box(x, y, w, d, base, top, color, finish = 'metal') {
  const lower = rect(x,y,w,d,base), upper = rect(x,y,w,d,top);
  return [[upper,color,finish], ...lower.map((p,i) => [[p,lower[(i+1)%4],upper[(i+1)%4],upper[i]],color,finish])];
}

export function streetProps(road, station, start, end, index, buildings = []) {
  if (!road.sidewalk || end - start < 25) return [];
  const faces = [];
  const place = (at, side, model, beyond = 0) => {
    const origin = station(road.curve,at), p = origin(0,0), q = origin(1,0);
    const nx = q.x-p.x, ny = q.y-p.y;
    const offset = side * (road.width / 2 + road.sidewalk * .68 + beyond);
    for (const [points,color,finish] of model) faces.push([points.map(v=>({
      x:p.x + ny*v.x + nx*(v.y+offset), y:p.y - nx*v.x + ny*(v.y+offset), z:v.z,
    })),color,finish]);
  };
  for (let at=start+14; at<end-6; at+=53) {
    const side = index%2 ? -1 : 1;
    place(at,side,[
      ...box(-.23,-.23,.46,.46,0,10.8,'#39434a'),
      ...box(-.72,-.54,1.44,1.08,0,.7,'#6d7471','stone'),
      ...box(-.25,-side*1.65,.5,1.8,10.5,10.86,'#465055'),
      ...box(-.75,-side*1.7-.35,1.5,.9,10.37,10.65,'#d4d7c8','lamp'),
    ]);
    if ((index+Math.floor(at))%3===0) place(at+5,side,[
      ...box(-.55,-.48,1.1,.96,.08,2.1,'#36534a'), ...box(-.6,-.52,1.2,1.04,2.1,2.35,'#253c38'),
    ]);
  }
  if(index%9===2 && end-start>38){
    place(start+9,-1,[...box(-2.2,-.4,4.4,.8,1.05,1.3,'#9b8565','wood'),
      ...box(-2.2,.31,4.4,.16,1.3,2.4,'#a18c69','wood'),
      ...box(-1.6,-.29,.18,.58,.05,1.05,'#4b5952'),...box(1.42,-.29,.18,.58,.05,1.05,'#4b5952')]);
  }
  if(index%17===3 && end-start>35){
    const point=road.curve.point(.5), label=point.x<330?'PLAGE':point.x>750?'PARENTIS':point.y<235?'LAC':'BOURG';
    place(start+12,1,[...box(-.13,-.13,.26,.26,0,6.6,'#8e9990'),
      ...box(-3.9,-.17,7.8,.34,4.8,6.6,'#364e48'),
      [[{x:3.72,y:-.19,z:4.97},{x:-3.72,y:-.19,z:4.97},{x:-3.72,y:-.19,z:6.44},{x:3.72,y:-.19,z:6.44}],'#36594e',label]]);
  }
  // Parked cars stay outside the carriageway and are visual scenery only.
  if (index%3===0 && end-start>42) {
    const at = start + (end-start)*.55;
    const offset = road.width / 2 + road.sidewalk + 3;
    const bay = station(road.curve, at)(offset, 0);
    if (buildings.some(object => object.footprint && Math.hypot(object.center.x - bay.x, object.center.y - bay.y) < (object.yard ?? 13) + 7)) return faces;
    const color=['#677d85','#a39885','#6c7277','#8d665a'][index%4];
    const model = [[rect(-5.4,-2.8,10.8,5.6,.06),'#676b67','asphalt'],
      [rect(-5.3,-2.65,.14,5.3,.11),'#d9d3be'],[rect(5.16,-2.65,.14,5.3,.11),'#d9d3be'],
      [rect(-5.3,2.52,10.6,.14,.11),'#d9d3be'],
      ...box(-4.3,-1.9,8.6,3.8,.65,2.3,color,'car-paint'),
      ...box(-2.7,-1.55,4.6,3.1,2.3,4.25,'#4e6971','glass'),
      ...box(-2.65,-1.58,4.5,3.16,4.25,4.5,color,'car-paint')];
    for (const x of [-2.7,2.7]) for (const y of [-2.05,1.35]) model.push(...box(x-.65,y,1.3,.5,.1,1.55,'#252b30','rubber'));
    place(at,1,model,road.sidewalk*.32+3);
  }
  return faces;
}
