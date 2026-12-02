const cues = {
  pickup: [[660, 0, 0.09], [910, 0.055, 0.13]],
  delivery: [[523, 0, 0.18], [659, 0.055, 0.19], [784, 0.11, 0.27]],
  hit: [[115, 0, 0.27, 'triangle']],
  wave: [[330, 0, 0.14], [495, 0.1, 0.16], [660, 0.2, 0.32]],
  near: [[1350, 0, 0.065]],
  end: [[220, 0, 0.16], [165, 0.13, 0.2], [110, 0.29, 0.35, 'triangle']],
};

export function createAudio() {
  let context;
  let muted = false;

  return {
    get muted() { return muted; },
    unlock() {
      if (!window.AudioContext) return;
      try {
        context ??= new AudioContext();
        if (context.state === 'suspended') context.resume().catch(() => {});
      } catch {
        // Sound is optional when the browser cannot open an audio device.
      }
    },
    toggle() { muted = !muted; },
    play(cue) {
      if (muted || context?.state !== 'running') return;
      for (const [pitch, offset, duration, type = 'sine'] of cues[cue]) {
        const start = context.currentTime + offset;
        const note = context.createOscillator();
        const volume = context.createGain();
        note.type = type;
        note.frequency.setValueAtTime(pitch, start);
        if (cue === 'hit') note.frequency.exponentialRampToValueAtTime(42, start + duration);
        volume.gain.setValueAtTime(0.001, start);
        volume.gain.exponentialRampToValueAtTime(0.115, start + 0.012);
        volume.gain.exponentialRampToValueAtTime(0.001, start + duration);
        note.connect(volume).connect(context.destination);
        note.start(start);
        note.stop(start + duration);
      }
    },
  };
}
