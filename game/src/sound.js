// Sound, synthesized live with WebAudio: no audio files, nothing to load, nothing to
// fetch. Every effect is a few oscillators and a noise buffer, built on first use.
export function createSound() {
  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      const len = ctx.sampleRate * 0.3;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq0, freq1, dur, type, gain) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freq1), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, filterFreq, gain) {
    if (muted || !ensure()) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    play(name) {
      if (muted) return;
      switch (name) {
        case 'punch':
          tone(160, 55, 0.12, 'sine', 0.5);
          noise(0.08, 900, 0.3);
          break;
        case 'special':
          tone(220, 880, 0.25, 'sawtooth', 0.25);
          tone(110, 45, 0.3, 'sine', 0.6);
          noise(0.2, 2400, 0.25);
          break;
        case 'block':
          tone(820, 620, 0.07, 'square', 0.18);
          tone(1240, 1240, 0.05, 'square', 0.08);
          break;
        case 'jump':
          noise(0.14, 1600, 0.12);
          break;
        case 'ko':
          tone(90, 30, 0.6, 'sine', 0.7);
          noise(0.5, 500, 0.4);
          break;
        case 'bell':
          tone(880, 880, 0.5, 'sine', 0.25);
          tone(1318, 1318, 0.4, 'sine', 0.15);
          break;
        default:
          break;
      }
    },
  };
}
