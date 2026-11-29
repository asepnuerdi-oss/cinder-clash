// Cinder Clash — synthesized sound. One job: every sound effect, made with
// the Web Audio API from oscillators and filtered noise, so the game ships
// no audio files at all. Created lazily on the first user gesture.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    ensure();
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  function noise(dur, vol, cutoff) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted: () => muted,
    swing() { tone(520, 0.07, 'triangle', 0.12, 300); },
    hit(light) {
      noise(0.09, light ? 0.25 : 0.4, light ? 2400 : 1200);
      tone(light ? 220 : 140, 0.1, 'square', 0.18, 70);
    },
    block() {
      tone(340, 0.06, 'square', 0.1, 260);
      noise(0.05, 0.12, 3600);
    },
    jump() { tone(280, 0.12, 'sine', 0.1, 520); },
    ko() {
      tone(90, 0.5, 'sawtooth', 0.25, 40);
      noise(0.4, 0.35, 700);
    },
    round() {
      tone(440, 0.1, 'triangle', 0.2);
      setTimeout(() => tone(660, 0.16, 'triangle', 0.2), 110);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) =>
        setTimeout(() => tone(f, 0.18, 'triangle', 0.18), i * 120));
    },
  };
}
