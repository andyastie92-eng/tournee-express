// A static height field lets the mobile shader receive shadows on facades as well as roads.
// It is baked once; it is not ray tracing and adds no per-frame scene traversal.
export function makeCityHeightField(objects, bounds) {
  const image = document.createElement('canvas');
  image.width = image.height = 1024;
  const ctx = image.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, image.width, image.height);
  ctx.scale(image.width / (bounds.right - bounds.left), image.height / (bounds.bottom - bounds.top));
  ctx.translate(-bounds.left, -bounds.top);
  ctx.globalCompositeOperation = 'lighten';
  const shade = z => { const n = Math.round(Math.max(0, Math.min(1, z / 80)) * 255); return `rgb(${n} ${n} ${n})`; };
  for (const object of objects) {
    if (object.canopy) {
      const { x, y } = object.center;
      const { radius, height } = object.canopy;
      const crown = ctx.createRadialGradient(x, y, radius * .3, x, y, radius);
      crown.addColorStop(0, shade(height + radius * .25));
      crown.addColorStop(.85, shade(height - radius * .18));
      crown.addColorStop(1, '#000');
      ctx.fillStyle = crown; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    for (const [points, color] of object.faces) {
      if (!color || !points.some(p => p.z > .8)) continue;
      const [a, b, c] = points;
      const az = a.z ?? 0;
      const det = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
      if (Math.abs(det) < .02) continue;
      const dzB = (b.z ?? 0) - az, dzC = (c.z ?? 0) - az;
      const gx = (dzB * (c.y - a.y) - dzC * (b.y - a.y)) / det;
      const gy = ((b.x - a.x) * dzC - (c.x - a.x) * dzB) / det;
      const magnitude = gx * gx + gy * gy;
      if (magnitude > .0001) {
        const from = { x: a.x - gx * az / magnitude, y: a.y - gy * az / magnitude };
        const gradient = ctx.createLinearGradient(from.x, from.y, from.x + gx * 80 / magnitude, from.y + gy * 80 / magnitude);
        gradient.addColorStop(0, '#000'); gradient.addColorStop(1, '#fff'); ctx.fillStyle = gradient;
      } else ctx.fillStyle = shade(a.z ?? 0);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); for (const p of points.slice(1)) ctx.lineTo(p.x, p.y); ctx.closePath(); ctx.fill();
    }
  }
  return image;
}

export function paintCinematicGrade(ctx, width, height, dusk) {
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const grade = ctx.createLinearGradient(0, 0, 0, height);
  grade.addColorStop(0, dusk ? '#f5bc7b' : '#c6d6d5');
  grade.addColorStop(.5, dusk ? '#c29c72' : '#9aaca3');
  grade.addColorStop(1, '#344d61');
  ctx.globalAlpha = .23; ctx.fillStyle = grade; ctx.fillRect(0, 0, width, height);
  ctx.restore();
}
