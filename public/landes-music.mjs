// Original theme for Tournée Express: no borrowed melody, recording,
// soundfont or external sample. All instruments are synthesized here.
export const MUSIC_TITLE = 'Les chemins des pins';
export const MUSIC_TEMPO = 104;
const step = 60 / MUSIC_TEMPO / 2;
export const MUSIC_BAR = step * 6;

// Six eighth-note beats per bar, with a fifre-like lead and soft accordion.
const first = [
  [[67, 2], [71, 1], [74, 2], [71, 1]],
  [[69, 1], [71, 1], [74, 2], [69, 1], [66, 1]],
  [[67, 1], [71, 1], [76, 2], [74, 1], [71, 1]],
  [[72, 2], [76, 1], [74, 1], [72, 1], [67, 1]],
  [[71, 2], [74, 1], [79, 1], [76, 1], [74, 1]],
  [[72, 1], [71, 1], [69, 2], [67, 1], [69, 1]],
  [[74, 2], [72, 1], [71, 1], [69, 1], [66, 1]],
  [[67, 3], [71, 1], [69, 1], [null, 1]],
];
const answer = [
  [[71, 1], [74, 1], [79, 2], [76, 1], [74, 1]],
  [[78, 2], [74, 1], [69, 2], [66, 1]],
  [[76, 2], [79, 1], [78, 1], [76, 1], [71, 1]],
  [[72, 1], [76, 1], [79, 2], [76, 1], [72, 1]],
  [[74, 1], [71, 1], [67, 2], [71, 1], [74, 1]],
  [[72, 2], [76, 1], [74, 1], [72, 1], [69, 1]],
  [[69, 1], [72, 1], [74, 2], [78, 1], [74, 1]],
  [[79, 3], [74, 2], [null, 1]],
];
const bridge = [
  [[76, 3], [79, 1], [78, 1], [76, 1]],
  [[79, 2], [76, 1], [72, 2], [76, 1]],
  [[74, 1], [71, 1], [67, 2], [71, 1], [74, 1]],
  [[78, 2], [76, 1], [74, 2], [69, 1]],
  [[71, 1], [76, 1], [79, 2], [78, 1], [76, 1]],
  [[76, 2], [72, 1], [67, 2], [72, 1]],
  [[69, 1], [72, 1], [78, 2], [76, 1], [74, 1]],
  [[72, 2], [69, 1], [66, 2], [null, 1]],
];
const closing = first.map(bar => bar.map(note => [...note]));
closing[3] = [[76, 2], [74, 1], [72, 2], [67, 1]];
closing[7] = [[71, 1], [69, 1], [67, 3], [null, 1]];
export const MUSIC_PHRASES = [...first, ...answer, ...bridge, ...closing];
export const MUSIC_DURATION = MUSIC_PHRASES.length * MUSIC_BAR;

const harmony = {
  G: { bass: 43, fifth: 50, notes: [55, 59, 62] },
  D: { bass: 38, fifth: 45, notes: [54, 57, 62] },
  E: { bass: 40, fifth: 47, notes: [55, 59, 64] },
  C: { bass: 36, fifth: 43, notes: [55, 60, 64] },
  A: { bass: 45, fifth: 52, notes: [57, 60, 64] },
};
const chords = [
  ...Array.from({ length: 2 }, () => ['G', 'D', 'E', 'C', 'G', 'A', 'D', 'G']).flat(),
  'E', 'C', 'G', 'D', 'E', 'C', 'D', 'D',
  'G', 'D', 'E', 'C', 'G', 'A', 'D', 'G',
];

export function musicBarEvents(index) {
  const bar = ((index % MUSIC_PHRASES.length) + MUSIC_PHRASES.length) % MUSIC_PHRASES.length;
  const events = [];
  let beat = 0;
  for (const [note, length] of MUSIC_PHRASES[bar]) {
    if (note !== null) events.push({ instrument: 'fifre', note, at: beat * step,
      duration: length * step * .9, volume: beat === 0 || beat === 3 ? .155 : .133, pan: -.13 });
    beat += length;
  }
  const chord = harmony[chords[bar]];
  for (const [at, note] of [[0, chord.bass], [3, chord.fifth]]) {
    events.push({ instrument: 'bass', note, at: at * step, duration: step * 1.7, volume: .17, pan: 0 });
  }
  for (const at of [1, 2, 4, 5]) {
    for (const note of chord.notes) events.push({ instrument: 'accordion', note, at: at * step + .008,
      duration: step * .72, volume: at === 1 || at === 4 ? .023 : .018, pan: .21 });
  }
  for (let at = 0; at < 6; at++) events.push({ instrument: at % 3 === 0 ? 'drum' : 'brush', at: at * step,
    duration: at % 3 === 0 ? .15 : .075, volume: at % 3 === 0 ? .075 : .038, pan: -.24 });
  return events;
}

const frequency = note => 440 * 2 ** ((note - 69) / 12);

export function createLandesPlayer(context, destination) {
  const voices = new Set();
  const fifre = context.createPeriodicWave(new Float32Array(7), new Float32Array([0, 1, .24, .11, .05, .02, .009]));
  const accordion = context.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, .34, .19, .13, .075, .04, .025, .013]));
  const noise = context.createBuffer(1, Math.ceil(context.sampleRate * .3), context.sampleRate);
  let seed = 81621;
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    samples[i] = seed / 4294967296 * 2 - 1;
  }

  function play(event, when) {
    const time = Math.max(context.currentTime, when + event.at);
    const gain = context.createGain();
    const tonal = event.instrument === 'fifre' || event.instrument === 'accordion' || event.instrument === 'bass';
    const source = event.instrument === 'brush' ? context.createBufferSource() : context.createOscillator();
    let filter;
    let pan;
    if (event.instrument === 'brush') {
      source.buffer = noise;
      filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2400;
      filter.Q.value = .65;
      source.connect(filter).connect(gain);
    } else {
      if (event.instrument === 'fifre') source.setPeriodicWave(fifre);
      else if (event.instrument === 'accordion') source.setPeriodicWave(accordion);
      else source.type = event.instrument === 'bass' ? 'triangle' : 'sine';
      source.frequency.setValueAtTime(tonal ? frequency(event.note) : 106, time);
      if (event.instrument === 'drum') source.frequency.exponentialRampToValueAtTime(57, time + .13);
      if (event.instrument === 'fifre') {
        for (let t = .09; t < event.duration; t += .045) source.detune.setValueAtTime(Math.sin(t * 31) * 5, time + t);
      }
      if (event.instrument === 'accordion') source.detune.value = event.note % 2 ? -3 : 3;
      source.connect(gain);
    }
    const attack = tonal ? event.instrument === 'bass' ? .012 : .026 : .004;
    const release = tonal ? .055 : .02;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(event.volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(Math.max(.0002, event.volume * (tonal ? .75 : .08)), time + event.duration);
    gain.gain.linearRampToValueAtTime(0, time + event.duration + release);
    if (context.createStereoPanner) {
      pan = context.createStereoPanner();
      pan.pan.value = event.pan;
      gain.connect(pan).connect(destination);
    } else gain.connect(destination);
    voices.add(source);
    source.onended = () => {
      voices.delete(source);
      source.disconnect();
      gain.disconnect();
      filter?.disconnect();
      pan?.disconnect();
    };
    source.start(time);
    source.stop(time + event.duration + release + .01);
  }

  let timer;
  let nextBar;
  let index = 0;
  function scheduleBar(bar, when) {
    for (const event of musicBarEvents(bar)) play(event, when);
  }
  function pump() {
    if (nextBar < context.currentTime - .3) nextBar = context.currentTime + .045;
    while (nextBar < context.currentTime + .2) {
      scheduleBar(index++, nextBar);
      nextBar += MUSIC_BAR;
    }
  }
  return {
    scheduleBar,
    start() {
      if (timer !== undefined) return;
      index = 0;
      nextBar = context.currentTime + .075;
      pump();
      timer = setInterval(pump, 100);
    },
    stop() {
      clearInterval(timer);
      timer = undefined;
      for (const voice of voices) {
        try { voice.stop(context.currentTime + .1); } catch {}
      }
    },
  };
}
