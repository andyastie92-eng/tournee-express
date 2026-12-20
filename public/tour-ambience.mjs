import { createLandesPlayer, MUSIC_TITLE } from './landes-music.mjs';

const preference = 'tournee-express-sound';
const volumePreference = 'tournee-express-music-volume';

export function initTourSound(button) {
  const $ = id => document.getElementById(id);
  const dialog = $('music-dialog');
  const toggle = $('music-toggle');
  const slider = $('music-volume');
  const status = $('music-status');
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  let enabled = false;
  let volume = 35;
  try {
    enabled = localStorage.getItem(preference) === 'on';
    const saved = localStorage.getItem(volumePreference);
    if (saved !== null && Number.isFinite(Number(saved))) volume = Math.max(0, Math.min(100, Number(saved)));
  } catch {}
  let context;
  let master;
  let seaLevel;
  let music;
  let playing = false;
  let nearSea = false;
  let preparation = 0;
  let suspendTimer;
  let error = '';
  let effectsEnabled = true, effectsVolume = 35, effects;
  try {
    effectsEnabled = localStorage.getItem('tournee-express-effects') !== 'off';
    const saved = localStorage.getItem('tournee-express-effects-volume');
    if (saved !== null && Number.isFinite(Number(saved))) effectsVolume = Math.max(0, Math.min(100, Number(saved)));
  } catch {}

  function render() {
    const label = enabled ? 'Couper la musique de fond' : 'Activer la musique de fond';
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', label);
    button.title = label;
    button.dataset.playing = String(playing && volume > 0);
    toggle.textContent = enabled ? 'Couper la musique' : 'Écouter la musique';
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.disabled = !Audio;
    button.disabled = !Audio;
    slider.disabled = !Audio;
    slider.value = String(volume);
    slider.setAttribute('aria-valuetext', `${volume} %`);
    $('music-volume-value').textContent = `${volume} %`;
    $('effects-toggle').textContent = effectsEnabled ? 'Couper les effets sonores' : 'Activer les effets sonores';
    $('effects-toggle').setAttribute('aria-pressed', String(effectsEnabled));
    $('effects-toggle').disabled = $('effects-volume').disabled = !Audio;
    $('effects-volume').value = String(effectsVolume);
    $('effects-volume').setAttribute('aria-valuetext', `${effectsVolume} %`);
    $('effects-volume-value').textContent = `${effectsVolume} %`;
    let message = 'Musique coupée. Tu peux l’activer quand tu veux.';
    if (!Audio) message = 'Le son n’est pas disponible dans ce navigateur.';
    else if (error) message = error;
    else if (enabled) message = document.hidden ? 'Musique en pause.' : volume === 0 ? 'Volume à zéro. Monte-le pour écouter le thème.' :
      playing ? `${MUSIC_TITLE} · Lecture en boucle` : 'La musique démarrera avec ta prochaine tournée. Tu peux aussi utiliser le bouton ♪ sur la carte.';
    status.textContent = message;
  }

  function updateLevel() {
    if (!context || !master) return;
    const audible = enabled && playing && !document.hidden;
    master.gain.setTargetAtTime(audible ? volume / 100 * .72 : 0, context.currentTime, .075);
    seaLevel.gain.setTargetAtTime(audible && nearSea ? .045 : 0, context.currentTime, .35);
    effects?.gain.setTargetAtTime(effectsEnabled && !document.hidden ? effectsVolume / 100 * .15 : 0, context.currentTime, .025);
  }

  function makeGraph() {
    master = context.createGain();
    master.gain.value = 0;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 2.6;
    compressor.attack.value = .008;
    compressor.release.value = .23;
    master.connect(compressor).connect(context.destination);
    effects = context.createGain();
    effects.gain.value = effectsEnabled ? effectsVolume / 100 * .15 : 0;
    effects.connect(compressor);
    music = createLandesPlayer(context, master);
    const buffer = context.createBuffer(1, context.sampleRate * 7, context.sampleRate);
    const samples = buffer.getChannelData(0);
    let filtered = 0;
    for (let i = 0; i < samples.length; i++) {
      const phase = i / samples.length * Math.PI * 2;
      filtered = .91 * filtered + .09 * (Math.random() * 2 - 1);
      samples[i] = filtered * (.22 + .78 * Math.sin(phase / 2) ** 4);
    }
    const wave = context.createBufferSource();
    wave.buffer = buffer;
    wave.loop = true;
    seaLevel = context.createGain();
    seaLevel.gain.value = 0;
    wave.connect(seaLevel).connect(master);
    wave.start();
  }

  function pause(force = false) {
    preparation++;
    playing = false;
    updateLevel();
    music?.stop();
    clearTimeout(suspendTimer);
    if (context) suspendTimer = setTimeout(() => {
      if (!playing && (force || document.hidden || !effectsEnabled)) void context.suspend().catch(() => {});
    }, 170);
    render();
  }

  async function prepare() {
    if ((!enabled && !effectsEnabled) || !Audio || document.hidden) return;
    const run = ++preparation;
    clearTimeout(suspendTimer);
    try {
      context ??= new Audio();
      if (!master) makeGraph();
      await context.resume();
      if (run !== preparation || !enabled || document.hidden) return;
      if (context.state !== 'running') throw new Error('resume');
      if (enabled) music.start();
      playing = enabled;
      error = '';
      updateLevel();
    } catch {
      playing = false;
      error = 'Le navigateur a mis le son en pause. Coupe puis réactive la musique pour la relancer.';
      updateLevel();
    }
    render();
  }

  function switchMusic() {
    enabled = !enabled;
    error = '';
    try { localStorage.setItem(preference, enabled ? 'on' : 'off'); } catch {}
    render();
    if (enabled) void prepare();
    else pause();
  }
  button.addEventListener('click', switchMusic);
  toggle.addEventListener('click', switchMusic);
  $('music-open').addEventListener('click', () => { render(); dialog.showModal(); });
  slider.addEventListener('input', () => {
    volume = Math.max(0, Math.min(100, Number(slider.value)));
    try { localStorage.setItem(volumePreference, String(volume)); } catch {}
    updateLevel();
    render();
  });
  function effect(kind) {
    if (!effectsEnabled || !effectsVolume || !context || context.state !== 'running' || document.hidden) return;
    const notes = { select: [440], order: [440, 554], pickup: [392, 523], delivered: [523, 659, 784], finish: [392, 523, 659, 784], record: [659, 784, 988, 1319] }[kind];
    if (!notes) return;
    for (const [i, frequency] of notes.entries()) {
      const tone = context.createOscillator(), envelope = context.createGain();
      const start = context.currentTime + i * .085;
      tone.type = 'sine'; tone.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(.8, start + .012);
      envelope.gain.exponentialRampToValueAtTime(.001, start + .17);
      tone.connect(envelope).connect(effects);
      tone.onended = () => { tone.disconnect(); envelope.disconnect(); };
      tone.start(start); tone.stop(start + .19);
    }
  }
  $('effects-toggle').addEventListener('click', () => {
    effectsEnabled = !effectsEnabled;
    try { localStorage.setItem('tournee-express-effects', effectsEnabled ? 'on' : 'off'); } catch {}
    updateLevel(); render();
    if (effectsEnabled) void prepare().then(() => effect('select'));
    else if (!enabled) pause();
  });
  $('effects-volume').addEventListener('input', () => {
    effectsVolume = Math.max(0, Math.min(100, Number($('effects-volume').value)));
    try { localStorage.setItem('tournee-express-effects-volume', String(effectsVolume)); } catch {}
    updateLevel(); render();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else if (enabled) void prepare();
  });
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', event => { if (event.persisted && enabled) void prepare(); });
  render();
  return {
    prepare, effect,
    update(value) {
      if (nearSea === value) return;
      nearSea = value;
      updateLevel();
    },
  };
}
