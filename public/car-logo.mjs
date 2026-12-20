export const carLogoFinish = 'car-logo';
let logo;

export function getCarLogo() {
  if (!logo) {
    logo = new Image();
    logo.src = '/speed-food-vehicle-logo.webp';
  }
  return logo;
}

export function paintCarLogo(context, vertices) {
  const image = getCarLogo();
  if (!image.naturalWidth) return;
  const [bottomRight, bottomLeft, topLeft, topRight] = vertices;
  const across = { x: topRight.x - topLeft.x, y: topRight.y - topLeft.y };
  const down = { x: bottomLeft.x - topLeft.x, y: bottomLeft.y - topLeft.y };
  context.save();
  context.beginPath();
  context.moveTo(topLeft.x, topLeft.y);
  for (const point of [topRight, bottomRight, bottomLeft]) context.lineTo(point.x, point.y);
  context.closePath();
  context.clip();
  context.transform(across.x, across.y, down.x, down.y, topLeft.x, topLeft.y);
  context.drawImage(image, 0, 0, 1, 1);
  context.restore();
}
