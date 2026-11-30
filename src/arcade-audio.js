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

export function createArcadeAudio({ volume = .35, music = false } = {}) {
  let context, master, musicBus, timer, disposed = false;
  let level = normalize(volume), musicEnabled = Boolean(music), beat = 0;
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
    if (!context || voices.size >= 48) return;
    const [from, to, duration, amplitude, type, delay = 0] = spec;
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
      gain.gain.exponentialRampToValueAtTime(amplitude, now + Math.min(.012, duration / 3));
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
    if (!musicEnabled || !level || context?.state !== 'running') return;
    const notes = [130.81, 164.81, 196, 164.81, 110, 130.81, 164.81, 196];
    const f = notes[beat++ % notes.length];
    tone([f, f, .65, .075, 'sine'], -.22, musicBus);
    if (beat % 4 === 1) tone([f * 4, f * 4, .4, .022, 'sine'], .25, musicBus);
  }
  function syncMusic() {
    if (timer != null) { clearInterval(timer); timer = undefined; }
    if (!musicEnabled || !level || context?.state !== 'running' || disposed) return;
    tickMusic();
    timer = setInterval(tickMusic, 750);
  }
  async function unlock() {
    if (!ensure()) return false;
    try {
      if (context.state === 'suspended' || context.state === 'interrupted') await context.resume();
      if (disposed) return false;
      if (timer == null) syncMusic();
      return context.state === 'running';
    } catch { return false; }
  }
  function play(kind, { pan = 0 } = {}) {
    if (!level || !Object.hasOwn(cues, kind) || !ensure()) return;
    const position = Number.isFinite(pan) ? clamp(pan, -1, 1) : 0;
    const emit = () => { if (!disposed && level) for (const spec of cues[kind]) tone(spec, position); };
    if (context.state === 'running') emit();
    else unlock().then(ok => { if (ok) emit(); });
  }
  function setVolume(value) {
    level = normalize(value);
    if (master) master.gain.setTargetAtTime(level, context.currentTime, .025);
    if (!level) for (const voice of [...voices]) stopVoice(voice);
    syncMusic();
  }
  function setMusic(enabled) {
    musicEnabled = Boolean(enabled);
    if (musicBus) musicBus.gain.setTargetAtTime(musicEnabled ? .35 : 0, context.currentTime, .04);
    if (!musicEnabled) for (const voice of [...activeMusic]) stopVoice(voice);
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
  return { play, unlock, setVolume, setMusic, dispose };
}
