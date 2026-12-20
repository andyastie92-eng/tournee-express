import { PORTRAIT_ATLAS, courierPortraits } from './characters.mjs';
import { couriers } from './progression.mjs';
import { getCarLogo } from './car-logo.mjs';

const number = new Intl.NumberFormat('fr-FR');
const loadImage = async src => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

function box(ctx, x, y, w, h, radius, fill, stroke) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill; ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function text(ctx, value, x, y, size, color, weight = 750, maxWidth) {
  ctx.font = `${weight} ${size}px "Bricolage Grotesque", system-ui, sans-serif`;
  while (maxWidth && ctx.measureText(value).width > maxWidth && size > 18) {
    size -= 2;
    ctx.font = `${weight} ${size}px "Bricolage Grotesque", system-ui, sans-serif`;
  }
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export async function makeStoryCard(data, format, drawCar) {
  await document.fonts.ready;
  const [atlas] = await Promise.all([loadImage(PORTRAIT_ATLAS), getCarLogo().decode().catch(() => {})]);
  const square = format === 'square'||format==='postcard';
  const canvas = document.createElement('canvas');
  canvas.width = 1080; canvas.height = square ? 1080 : 1920;
  const ctx = canvas.getContext('2d');
  const background = ctx.createLinearGradient(0, 0, 1080, canvas.height);
  background.addColorStop(0, '#142d36'); background.addColorStop(.6, '#101f2a'); background.addColorStop(1, '#1e3937');
  ctx.fillStyle = background; ctx.fillRect(0, 0, 1080, canvas.height);
  const halo = ctx.createRadialGradient(640, square ? 390 : 735, 40, 640, square ? 390 : 735, 650);
  halo.addColorStop(0, '#ed98663d'); halo.addColorStop(1, '#ed986600');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, 1080, canvas.height);
  ctx.save();
  ctx.lineWidth = 4; ctx.strokeStyle = '#b7d6bc15';
  for (let i = 0; i < 6; i++) {
    const y = (square ? 240 : 560) + i * 87;
    ctx.beginPath(); ctx.moveTo(-100, y); ctx.bezierCurveTo(400, y - 100, 430, y + 330, 1250, y + 60); ctx.stroke();
  }
  ctx.restore();
  box(ctx, 60, 53, 78, 78, 24, '#fa8e58');
  ctx.textAlign = 'center'; text(ctx, 'SF', 99, 107, 33, '#17252c', 850);
  ctx.textAlign = 'left'; text(ctx, 'TOURNÉE EXPRESS', 160, 91, 39, '#f4f2e6', 850);
  text(ctx, 'BISCARROSSE · PARENTIS', 162, 124, 22, '#a9c7bc', 650);
  text(ctx, 'MA TOURNÉE', 60, square ? 184 : 328, square ? 60 : 105, '#ffe4b2', 850);
  if (!square) text(ctx, data.message||'Les petits trajets font les grands scores.', 65, 395, 33, '#d4e5da', 650, 950);

  const car = document.createElement('canvas'); car.width = 1000; car.height = 550;
  drawCar(car, { color: data.color, premium: data.premium });
  if(square)text(ctx,data.message||'Un petit tour dans les Landes.',64,220,27,'#d4e5da',650,950);
  if(format==='postcard'&&data.scene){
    const source=data.scene,ratio=Math.max(960/source.width,330/source.height),w=source.width*ratio,h=source.height*ratio;
    ctx.save();ctx.beginPath();ctx.roundRect(60,242,960,330,24);ctx.clip();ctx.drawImage(source,60+(960-w)/2,242+(330-h)*.75,w,h);ctx.restore();
  }else ctx.drawImage(car, square ? 145 : 8, square ? 222 : 446, square ? 930 : 1070, square ? 435 : 589);

  const chipY = square ? 590 : 1005;
  box(ctx, 60, chipY, 960, square ? 102 : 128, 27, '#243f42', '#63766a');
  const index = courierPortraits[data.driver] ?? 0;
  const size = atlas.naturalWidth / 4;
  ctx.save(); ctx.beginPath(); ctx.arc(121, chipY + (square ? 51 : 64), square ? 39 : 46, 0, Math.PI * 2); ctx.clip();
  const face = square ? 78 : 92;
  ctx.drawImage(atlas, index % 4 * size, Math.floor(index / 4) * size, size, size,
    121 - face / 2, chipY + (square ? 51 : 64) - face / 2, face, face);
  ctx.restore();
  const courier = couriers.find(driver => driver.id === data.driver)?.name ?? 'Alex';
  text(ctx, `AU VOLANT · ${courier.toUpperCase()}`, 185, chipY + (square ? 34 : 43), 20, '#a9c8b7', 650);
  text(ctx, data.nickname || courier, 183, chipY + (square ? 76 : 94), square ? 38 : 45, '#fff0d4', 800, 780);

  const panelY = square ? 720 : 1180;
  const panelH = square ? 226 : 375;
  box(ctx, 60, panelY, 960, panelH, 30, '#101f27', '#607568');
  ctx.textAlign = 'center';
  text(ctx, number.format(data.score), 540, panelY + (square ? 86 : 149), square ? 88 : 139, '#ffb16e', 850, 880);
  text(ctx, 'PIÈCES GAGNÉES', 540, panelY + (square ? 119 : 194), square ? 20 : 26, '#d5dcc8', 650);
  const metrics = [[number.format(data.delivered), 'livraisons'],
    [data.delivered ? `${Math.round(data.onTime / data.delivered * 100)} %` : '—', 'à l’heure'],
    [`×${data.combo}`, 'meilleure série']];
  for (const [i, [value, label]] of metrics.entries()) {
    const x = 225 + i * 315;
    text(ctx, value, x, panelY + (square ? 173 : 282), square ? 37 : 54, '#a2e3bf', 800, 280);
    text(ctx, label, x, panelY + (square ? 207 : 325), square ? 20 : 25, '#b8cec1', 650);
  }
  const modeName = { free: 'Tournée libre', daily: 'Défi Speed Food', rush: 'Rush de la plage', express: 'Défi express' }[data.mode] ?? 'Tournée libre';
  if (!square) {
    text(ctx, modeName, 540, 1630, 27, '#a9c8b7', 650);
    text(ctx, 'À toi de livrer dans les Landes.', 540, 1720, 49, '#fff0d4', 800, 950);
    text(ctx, location.host, 540, 1792, 24, '#d9af7d', 650, 940);
    text(ctx, 'UN JEU SPEED FOOD', 540, 1864, 22, '#aac2b5', 650);
  } else {
    text(ctx, 'À toi de livrer dans les Landes.', 540, 1002, 34, '#fff0d4', 800, 950);
    text(ctx, location.host, 540, 1045, 19, '#aac2b5', 650,950);
  }
  const blob = await new Promise((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('Image vide')), 'image/png'));
  return { blob, width: canvas.width, height: canvas.height };
}

export function initStoryShare({ drawCar }) {
  const $ = id => document.getElementById(id);
  const dialog = $('story-dialog');
  const image = $('score-story-image');
  const download = $('story-download');
  const share = $('story-share');
  const status = $('story-status');
  let round;
  let format = 'postcard';let messageTimer;
  const usage=kind=>document.dispatchEvent(new CustomEvent('game-usage',{detail:kind}));
  let file;
  let objectUrl;
  let generation = 0;

  async function render() {
    const run = ++generation;
    status.textContent = 'Préparation de ton image…';
    image.hidden = true;
    download.hidden = share.hidden = true;
    for (const button of $('story-formats').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.format === format));
    try {
      const { blob, width, height } = await makeStoryCard({...round,message:$('postcard-message').value}, format, drawCar);
      if (run !== generation) return;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(blob);
      const filename = `tournee-express-${format === 'story' ? 'story' : 'carre'}.png`;
      file = new File([blob], filename, { type: 'image/png' });
      image.src = objectUrl; image.hidden = false;
      download.href = objectUrl; download.download = filename; download.hidden = false;
      let canShareImage = false;
      try { canShareImage = Boolean(navigator.share && navigator.canShare?.({ files: [file] })); } catch {}
      share.hidden = !canShareImage;
      status.textContent = `${width} × ${height} · Prête pour ta story ou ta publication.`;
    } catch {
      status.textContent = 'L’image n’a pas pu être créée. Ferme cette fenêtre et réessaie.';
    }
  }

  $('story-open').addEventListener('click', () => {
    if (!round) return;
    usage('postcard_open');dialog.showModal();
    void render();
  });
  for (const button of $('story-formats').querySelectorAll('button')) button.addEventListener('click', () => {
    if (button.dataset.format === format) return;
    format = button.dataset.format;
    void render();
  });
  share.addEventListener('click', async () => {
    if (!file) return;
    try { await navigator.share({ files: [file], title: 'Ma tournée Speed Food' }); usage('postcard_shared'); }
    catch (error) { if (error.name !== 'AbortError') status.textContent = 'Tu peux enregistrer l’image puis l’ajouter à ta story.'; }
  });
  $('postcard-message').addEventListener('input',()=>{clearTimeout(messageTimer);messageTimer=setTimeout(()=>void render(),300);});
  download.addEventListener('click',()=>usage('postcard_downloaded'));
  dialog.addEventListener('close', () => { generation++;clearTimeout(messageTimer); });
  window.addEventListener('pagehide', () => { if (objectUrl) URL.revokeObjectURL(objectUrl); });
  return { setRound(data) { round = { ...data }; } };
}
