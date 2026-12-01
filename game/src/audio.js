'use strict';
/* ORBITAL SALVAGE — sound, synthesized, no audio files.
   One job: short WebAudio bleeps for grapple, grabs, hits and runs.
   Silent until the first user gesture (browsers demand it), and M mutes. */

function makeAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch (e) { /* no audio on this machine: stay silent */ }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(gain || 0.08, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, gain) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.setValueAtTime(gain || 0.15, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 900;
    src.connect(f).connect(g).connect(c.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    grapple() { tone(520, 0.12, 'square', 0.06, 880); },
    latch() { tone(880, 0.07, 'square', 0.07); },
    collect(tier) {
      const base = tier === 'EPIC' ? 660 : tier === 'RARE' ? 560 : 470;
      tone(base, 0.09, 'square', 0.08);
      setTimeout(() => tone(base * 1.5, 0.12, 'square', 0.08), 70);
    },
    hit() { noise(0.35, 0.2); tone(140, 0.3, 'sawtooth', 0.12, 55); },
    runComplete() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.14, 'square', 0.08), i * 90));
    },
    gameOver() {
      [392, 311, 233, 175].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.09), i * 130));
    },
  };
}
