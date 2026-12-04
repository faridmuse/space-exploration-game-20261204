// Starfall Expedition — synthesised sounds, no audio files.
// Every sound is an oscillator (or a short noise burst) shaped by an
// envelope through the Web Audio API. Audio starts on the first key or
// click, so the browser's autoplay rules are never in the way.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    gain.gain.setValueAtTime(vol, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopThrust();
      return muted;
    },
    get muted() { return muted; },
    click() { tone(660, 0.07, 'triangle', 0.12); },
    scan() { tone(880, 0.5, 'sine', 0.16, 1760); },
    surveyTick() { tone(520, 0.08, 'square', 0.06); },
    found() {
      tone(523, 0.16, 'triangle', 0.16);
      setTimeout(() => tone(784, 0.24, 'triangle', 0.16), 110);
      setTimeout(() => tone(1046, 0.32, 'triangle', 0.14), 240);
    },
    dock() { tone(392, 0.2, 'sine', 0.16); setTimeout(() => tone(587, 0.3, 'sine', 0.16), 150); },
    alarm() { tone(220, 0.3, 'sawtooth', 0.14, 180); },
    thud() { noiseBurst(0.18, 0.3, 500); },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.16), i * 160));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'sine', 0.14), i * 200));
    },
    startThrust() {
      if (muted || thrustNodes) return;
      const c = ensure();
      if (!c) return;
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 240;
      const gain = c.createGain();
      gain.gain.value = 0.05;
      osc.connect(filter).connect(gain).connect(c.destination);
      osc.start();
      thrustNodes = { osc, gain };
    },
    stopThrust() {
      if (!thrustNodes) return;
      try { thrustNodes.osc.stop(); } catch { /* already stopped */ }
      thrustNodes = null;
    },
  };
}
