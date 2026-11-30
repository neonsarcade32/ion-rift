// Original, abstract electronic arcade audio. No samples or external assets.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const cues = {
  pulse: [[620, 980, .08, .045, 'sine'], [1240, 780, .045, .018, 'triangle']],
  hit: [[880, 1320, .075, .055, 'triangle']],
  clear: [[523, 523, .13, .055, 'sine'], [784, 784, .16, .045, 'sine', .065], [1047, 1047, .22, .04, 'triangle', .12]],
  hurt: [[330, 250, .18, .055, 'triangle'], [220, 185, .22, .035, 'sine', .035]],
  upgrade: [[392, 392, .16, .06, 'sine'], [587, 587, .16, .05, 'sine', .09], [784, 784, .24, .045, 'triangle', .18]],
  recharge: [[330, 520, .19, .045, 'sine'], [660, 880, .12, .03, 'sine', .13]],
  menu: [[660, 820, .08, .04, 'sine']],
  alert: [[440, 440, .13, .045, 'triangle'], [440, 440, .13, .035, 'triangle', .2]],
  complete: [[392, 392, .3, .055, 'sine'], [494, 494, .3, .05, 'sine', .12], [587, 587, .3, .05, 'sine', .24], [784, 784, .45, .04, 'sine', .36]]
};
cues.start = cues.upgrade;
cues.pickup = cues.clear;
cues.routeBeacon = [[659, 659, .17, .035, 'sine'], [988, 988, .24, .025, 'sine', .14]];
cues.puzzleSuccess = [[523, 523, .19, .035, 'sine'], [659, 659, .22, .033, 'sine', .1], [784, 784, .3, .03, 'sine', .2]];
cues.puzzleInvalid = [[349, 330, .18, .032, 'sine'], [294, 294, .2, .022, 'triangle', .12]];
cues.restorationComplete = [[262, 262, .9, .035, 'sine'], [392, 392, .8, .025, 'sine', .15], [523, 523, .7, .028, 'sine', .3], [659, 659, .65, .023, 'sine', .45], [784, 784, .8, .02, 'sine', .6]];
cues.footstep = [[112, 74, .075, .022, 'triangle'], [260, 180, .04, .008, 'sine']];
cues.lift = [[130, 260, .55, .035, 'sine', 0, .16], [390, 520, .42, .018, 'sine', .12, .12]];
cues.terminal = [[740, 740, .11, .027, 'sine'], [554, 659, .19, .022, 'sine', .09]];
for (const [alias, name] of Object.entries({
  'route-beacon': 'routeBeacon', 'puzzle-success': 'puzzleSuccess',
  'puzzle-invalid': 'puzzleInvalid', 'restoration-complete': 'restorationComplete'
})) cues[alias] = cues[name];

const profiles = {
  station: { chords: [[98, 146.83, 196], [110, 164.81, 220], [87.31, 130.81, 174.61], [98, 146.83, 220]], drift: 2, chime: 3, texture: 'triangle' },
  observatory: { chords: [[110, 164.81, 246.94], [82.41, 164.81, 220]], drift: 3, chime: 4, texture: 'sine' },
  cargo: { chords: [[65.41, 98, 130.81], [73.42, 110, 146.83]], drift: 1.5, chime: 2, texture: 'triangle' },
  greenhouse: { chords: [[130.81, 196, 261.63], [146.83, 220, 293.66]], drift: 2.5, chime: 2.5, texture: 'sine' }
};
export function createArcadeAudio({ volume = .35, music = false, sector = 'station' } = {}) {
  let context, master, musicBus, timer, disposed = false, unlocked = false;
  let level = normalize(volume), musicEnabled = Boolean(music), beat = 0;
  let profile = profiles.station, resumePending, lastStep = -Infinity;
  function setSector(value) {
    const key = typeof value === 'string' ? value.toLowerCase() : '';
    const next = Object.hasOwn(profiles, key) ? profiles[key] : profiles.station;
    if (profile !== next) { profile = next; beat = 0; }
  }
  setSector(sector);
  const voices = new Set();
  const activeMusic = new Set();
  function normalize(value) {
    const n = Number(value);
    return Number.isFinite(n) ? clamp(n, 0, 1) : .35;
  }
  function ensure() {
    if (disposed) return false;
    if (context) return true;
    const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Audio) return false;
    try {
      context = new Audio();
      master = context.createGain();
      master.gain.value = level;
      master.connect(context.destination);
      musicBus = context.createGain();
      musicBus.gain.value = musicEnabled ? .35 : 0;
      musicBus.connect(master);
      return true;
    } catch {
      context?.close?.().catch(() => {});
      context = master = musicBus = undefined;
      return false;
    }
  }
  function stopVoice(voice) {
    try { voice.osc.stop(); } catch {}
    cleanup(voice);
  }
  function cleanup(voice) {
    if (!voices.delete(voice)) return;
    activeMusic.delete(voice);
    voice.osc.onended = null;
    for (const node of [voice.osc, voice.gain, voice.panner]) {
      try { node?.disconnect(); } catch {}
    }
  }
  function tone(spec, pan, bus = master) {
    if (!context || voices.size >= 48 || (bus === musicBus && activeMusic.size >= 10)) return;
    const [from, to, duration, amplitude, type, delay = 0, attack = .012] = spec;
    const now = context.currentTime + delay;
    const osc = context.createOscillator(), gain = context.createGain();
    const voice = { osc, gain, panner: null };
    voices.add(voice);
    if (bus === musicBus) activeMusic.add(voice);
    try {
      osc.type = type;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(to, now + duration);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(amplitude, now + Math.min(attack, duration / 3));
      gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
      osc.connect(gain);
      if (typeof context.createStereoPanner === 'function' && pan !== 0) {
        voice.panner = context.createStereoPanner();
        voice.panner.pan.value = pan;
        gain.connect(voice.panner);
        voice.panner.connect(bus);
      } else gain.connect(bus);
      osc.onended = () => cleanup(voice);
      osc.start(now);
      osc.stop(now + duration + .01);
    } catch { stopVoice(voice); }
  }
  function tickMusic() {
    if (!unlocked || !musicEnabled || !level || context?.state !== 'running') return;
    const { chords, drift, chime, texture } = profile;
    const step = beat++;
    const [root, fifth, upper] = chords[Math.floor(step / 4) % chords.length];
    if (step % 4 === 0) {
      tone([root, root * 1.003, 5.6, .038, 'sine', 0, 1.5], -.15, musicBus);
      tone([fifth, fifth * .999, 5.2, .024, 'sine', 0, 1.4], .2, musicBus);
      tone([upper, upper, 4.8, .014, texture, .2, 1.2], -.35, musicBus);
    }
    // Quiet ventilation-like tonal drift and occasional distant station chimes.
    tone([root * (drift + .01), root * (drift - .01), 1.65, .012, 'sine', 0, .48], step % 2 ? .38 : -.38, musicBus);
    if (step % 4 === 2) tone([upper * chime, upper * chime, 1.3, .012, 'sine', .15, .25], .5, musicBus);
  }
  function syncMusic() {
    if (!unlocked || !musicEnabled || !level || context?.state !== 'running' || disposed) {
      if (timer != null) { clearInterval(timer); timer = undefined; }
      return;
    }
    if (timer != null) return;
    tickMusic();
    timer = setInterval(tickMusic, 1500);
  }
  async function unlock() {
    if (!ensure()) return false;
    try {
      if (context.state === 'suspended' || context.state === 'interrupted') {
        resumePending ??= Promise.resolve(context.resume()).finally(() => { resumePending = undefined; });
        await resumePending;
      }
      if (disposed || context.state !== 'running') return false;
      unlocked = true;
      if (timer == null) syncMusic();
      return context.state === 'running';
    } catch { return false; }
  }
  function play(kind, { pan = 0 } = {}) {
    if (!unlocked || disposed || !level || !Object.hasOwn(cues, kind) || context?.state !== 'running') return;
    if (kind === 'footstep') {
      if (context.currentTime - lastStep < .2) return;
      lastStep = context.currentTime;
    }
    const position = Number.isFinite(pan) ? clamp(pan, -1, 1) : 0;
    for (const spec of cues[kind]) tone(spec, position);
  }
  function setVolume(value) {
    if (disposed) return;
    level = normalize(value);
    if (master) master.gain.setTargetAtTime(level, context.currentTime, .06);
    if (!level) for (const voice of [...voices]) stopVoice(voice);
    if (!level) beat = 0;
    syncMusic();
  }
  function setMusic(enabled) {
    if (disposed) return;
    musicEnabled = Boolean(enabled);
    if (musicBus) musicBus.gain.setTargetAtTime(musicEnabled ? .35 : 0, context.currentTime, .04);
    if (!musicEnabled) for (const voice of [...activeMusic]) stopVoice(voice);
    if (!musicEnabled) beat = 0;
    syncMusic();
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    syncMusic();
    for (const voice of [...voices]) stopVoice(voice);
    musicBus?.disconnect();
    master?.disconnect();
    if (context && context.state !== 'closed') context.close().catch(() => {});
  }
  return { play, unlock, setVolume, setMusic, setSector, dispose };
}
