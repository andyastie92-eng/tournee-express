import { createRenderBudget, createFrameMeter } from './render-budget.mjs';
export function pixelRatioFor(quality, ratio, width, height) {
  const cap = quality === 'battery' ? .85 : quality === 'fluid' ? 1 : quality === 'detail' ? 1.75 : 1.5;
  const budget = quality === 'battery' ? 450000 : quality === 'fluid' ? 700000 : quality === 'detail' ? 2100000 : 1400000;
  return Math.max(.65, Math.min(ratio || 1, cap, Math.sqrt(budget / Math.max(1, width * height))));
}

// « battery » : économie de batterie (30 img/s, résolution plus basse, décor immobile entre deux trajets).
export const QUALITIES = ['auto', 'fluid', 'battery', 'detail'];
// Rythme et détails ne dépendent que du réglage choisi ; aucune règle de jeu n’en dépend.
export function frameIntervalFor(quality, scale = 1) { return quality === 'fluid' || quality === 'battery' || quality === 'auto' && scale < .85 ? 1000 / 30 : 0; }
export function detailFor(quality, scale = 1) { return frameIntervalFor(quality, scale) ? 0 : quality === 'detail' ? 2 : 1; }
export const stillSceneryFor = quality => quality === 'battery';

export function reportSave(state, time) {
  const $ = id => document.getElementById(id);
  $('save-warning').hidden = state !== 'error';
  $('save-status').textContent = state === 'error'
    ? 'Le navigateur refuse la sauvegarde locale. Garde cette page ouverte et vérifie l’espace disponible ou les réglages du navigateur.'
    : state === 'recovered' ? 'Progression récupérée depuis la copie de secours sur cet appareil.'
      : `Progression enregistrée sur cet appareil${time ? ' à ' + new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(time) : ''}.`;
}

export function initGameSettings(onQuality) {
  const $ = id => document.getElementById(id);
  let quality = 'auto', refreshPending=false,lastReport=0;
  const budget=createRenderBudget(()=>{if(refreshPending)return;refreshPending=true;requestAnimationFrame(()=>{refreshPending=false;onQuality();});});
  try { const value = localStorage.getItem('tournee-express-quality'); if (QUALITIES.includes(value)) quality = value; } catch {}
  const control = $('graphics-quality');
  control.value = quality;
  function connection() {
    $('connection-note').hidden = navigator.onLine;
    $('connection-status').textContent = navigator.onLine ? 'Connexion disponible.' : 'Hors connexion : les crédits en attente seront réessayés au retour du réseau.';
  }
  $('settings-open').addEventListener('click', () => { connection(); $('settings-dialog').showModal(); });
  control.addEventListener('change', () => {
    quality = control.value;budget.reset();
    try { localStorage.setItem('tournee-express-quality', quality); } catch {}
    onQuality();
  });
  const meter=createFrameMeter($('perf-hud'),$('perf-hud-toggle'),()=>Math.round(budget.scale*100));
  window.addEventListener('online', connection);
  window.addEventListener('offline', connection);
  connection();
  document.addEventListener('visibilitychange',()=>{budget.reset();meter.reset();});
  return {
    frame(now,cost,info={}){
      if(info.active!==false)budget.sample(now,cost,quality==='auto');
      meter.sample(now,cost,info);
      if(info.active===false||now-lastReport<1000)return;lastReport=now;const v=budget.summary();
      $('performance-summary').textContent=`Dessin CPU : médiane ${v.median.toFixed(1)} ms · p95 ${v.p95.toFixed(1)} ms${meter.fps?' · rythme '+Math.round(meter.fps)+' img/s':''}. Résolution automatique : ${Math.round(v.scale*100)} %.${meter.byView()}${meter.enabled?(Number.isFinite(info.gpu)?` Temps GPU : ${info.gpu.toFixed(1)} ms.`:info.gpuTiming===false?' Temps GPU : non proposé par ce navigateur.':''):''}`;
    },
    reset:()=>{budget.reset();meter.reset();},
    get measuring(){return meter.enabled;},
    ratio: (width, height) => pixelRatioFor(quality, window.devicePixelRatio, width, height)*(quality==='auto'?budget.scale:1),
    interval: () => frameIntervalFor(quality, budget.scale),
    detail: () => detailFor(quality, budget.scale),
    stillScenery: () => stillSceneryFor(quality),
  };
}
