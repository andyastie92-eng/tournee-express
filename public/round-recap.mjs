// Temps forts du bilan : purement descriptif, calculé à partir des livraisons déjà validées.
// Aucun montant, délai ou gain n'est modifié ici.
const number = new Intl.NumberFormat('fr-FR');

export function initRoundRecap({ background, interpolate, home }) {
  const $ = id => document.getElementById(id);
  let deliveries = [];
  let path = [];
  let carried = null;
  let mapImage;

  function sampleLeg(start, end, version) {
    const points = [];
    for (let step = 0; step <= 24; step += 1) {
      const point = interpolate(start, end, step / 24, version);
      points.push({ x: point.x, y: point.y });
    }
    return points;
  }

  function drawRoute() {
    const canvas = $('result-route');
    if (!path.length) { canvas.hidden = true; return; }
    canvas.hidden = false;
    mapImage ??= background();
    const context = canvas.getContext('2d');
    const xs = path.map(point => point.x), ys = path.map(point => point.y);
    const pad = 34;
    let left = Math.min(...xs) - pad, right = Math.max(...xs) + pad;
    let top = Math.min(...ys) - pad, bottom = Math.max(...ys) + pad;
    const aspect = canvas.width / canvas.height;
    // Cadre au même format que le canevas, centré sur le trajet.
    if ((right - left) / (bottom - top) < aspect) {
      const grow = ((bottom - top) * aspect - (right - left)) / 2; left -= grow; right += grow;
    } else {
      const grow = ((right - left) / aspect - (bottom - top)) / 2; top -= grow; bottom += grow;
    }
    // Garde le cadre à l'intérieur du plan.
    const mapWidth = mapImage.width / 2, mapHeight = mapImage.height / 2;
    const shift = (low, high, limit) => high - low >= limit ? [(low + high - limit) / 2, (low + high + limit) / 2]
      : low < 0 ? [0, high - low] : high > limit ? [low - (high - limit), limit] : [low, high];
    [left, right] = shift(left, right, mapWidth);
    [top, bottom] = shift(top, bottom, mapHeight);
    const scale = canvas.width / (right - left);
    const scaleX = 2; // makeMap dessine le plan à l'échelle 2.
    const map = point => ({ x: (point.x - left) * scale, y: (point.y - top) * scale });
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#1a2f2b';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(mapImage, left * scaleX, top * scaleX, (right - left) * scaleX, (bottom - top) * scaleX, 0, 0, canvas.width, canvas.height);
    context.fillStyle = '#0d1a1f38';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.lineJoin = context.lineCap = 'round';
    for (const [color, size] of [['#fff7ea', 9], ['#ff8a3d', 5]]) {
      context.beginPath();
      path.forEach((point, index) => { const p = map(point); index ? context.lineTo(p.x, p.y) : context.moveTo(p.x, p.y); });
      context.strokeStyle = color;
      context.lineWidth = size;
      context.stroke();
    }
    const startPoint = map(path[0]);
    context.fillStyle = '#ff8a3d';
    context.strokeStyle = '#fff7ea';
    context.lineWidth = 3;
    context.beginPath(); context.roundRect(startPoint.x - 15, startPoint.y - 11, 30, 22, 6); context.fill(); context.stroke();
    context.fillStyle = '#fff7ea';
    context.font = '800 12px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('SF', startPoint.x, startPoint.y + 1);
    deliveries.forEach((delivery, index) => {
      const p = map(delivery.to);
      context.beginPath();
      context.arc(p.x, p.y, 12, 0, Math.PI * 2);
      context.fillStyle = delivery.happy ? '#2f8a62' : '#9a6a3a';
      context.fill();
      context.strokeStyle = '#fff7ea';
      context.stroke();
      context.fillStyle = '#fff7ea';
      context.fillText(String(index + 1), p.x, p.y + 1);
    });
  }

  function line(icon, label, text) {
    const item = document.createElement('li');
    const mark = document.createElement('span');
    mark.className = 'highlight-icon';
    mark.textContent = icon;
    mark.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = label;
    const copy = document.createElement('span');
    copy.textContent = text;
    body.append(title, copy);
    item.append(mark, body);
    return item;
  }

  return {
    reset() {
      deliveries = [];
      path = [];
      carried = null;
      $('result-highlights').hidden = true;
    },
    record({ order, companion, points, happy, early, area, place, client }) {
      const version = order.mapVersion;
      const last = path.at(-1) ?? home;
      if (!path.length) path.push({ x: home.x, y: home.y });
      // Une commande déjà chargée (retrait groupé) part directement de l'adresse précédente.
      if (carried !== order) path.push(...sampleLeg(last, order.restaurant, version).slice(1));
      path.push(...sampleLeg(carried === order ? last : order.restaurant, order.destination, version).slice(1));
      carried = companion ?? null;
      deliveries.push({ to: { x: order.destination.x, y: order.destination.y }, points, happy, early, area, place, client });
    },
    render(training) {
      const section = $('result-highlights');
      section.hidden = training || !deliveries.length;
      if (section.hidden) return;
      const list = $('result-highlight-list');
      list.replaceChildren();
      const best = deliveries.reduce((top, delivery) => delivery.points > top.points ? delivery : top);
      list.append(line('🏆', 'Meilleure livraison', `+${number.format(best.points)} pièces · ${best.place}`));
      const ahead = deliveries.filter(delivery => delivery.happy && delivery.early > 0)
        .reduce((top, delivery) => !top || delivery.early > top.early ? delivery : top, null);
      if (ahead) list.append(line('⏱', 'La plus en avance', `${ahead.client} · ${ahead.early} s avant l’heure`));
      const areas = new Map();
      for (const { area } of deliveries) if (area) areas.set(area, (areas.get(area) ?? 0) + 1);
      const [topArea] = [...areas].sort((a, b) => b[1] - a[1]);
      if (topArea) list.append(line('📍', 'Quartier du jour', `${topArea[0]} · ${topArea[1]} livraison${topArea[1] > 1 ? 's' : ''}`));
      drawRoute();
    },
  };
}
