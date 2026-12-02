// Tiny WebAudio synth: every sound is an oscillator blip made in code, no audio
// files. Nothing plays until the first user gesture unlocks the audio context.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  }

  /** Unlock audio from a user gesture (call from a key/click handler). */
  function unlock() {
    ensure();
  }

  function tone(freq, dur, type, volume, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), now + dur);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  return {
    unlock,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** Short blip when a parcel is picked up. */
    pickup() {
      tone(660, 0.09, 'sine', 0.18, 990);
    },
    /** Two-note chime when a parcel is delivered. */
    deliver() {
      tone(523, 0.12, 'triangle', 0.22);
      setTimeout(() => tone(784, 0.18, 'triangle', 0.22), 90);
    },
    /** Low thud when the hull is hit. */
    hit() {
      tone(160, 0.28, 'sawtooth', 0.3, 55);
    },
    /** Rising fanfare when a wave is cleared. */
    wave() {
      [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.2), i * 90));
    },
    /** High tick for a near-miss bonus. */
    nearMiss() {
      tone(1320, 0.06, 'sine', 0.12, 1760);
    },
    /** Descending buzz for game over. */
    gameOver() {
      [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'sawtooth', 0.18), i * 140));
    },
    /** Warning tick when an express parcel is about to expire. */
    expressTick() {
      tone(880, 0.05, 'square', 0.08);
    },
  };
}
