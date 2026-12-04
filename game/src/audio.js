// Synthesised WebAudio: no audio files, every sound is an oscillator or a
// short noise burst built at run time. Created lazily on the first user
// gesture so browsers allow it; a mute toggle silences everything.
export function createAudio() {
  let context = null;
  let muted = false;
  let thrustNodes = null;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, gainValue, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopThrust();
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 0.07, 'square', 0.05);
    },
    scanPing() {
      tone(880, 0.5, 'sine', 0.08, 1760);
    },
    scanDone() {
      tone(523, 0.12, 'sine', 0.09);
      setTimeout(() => tone(784, 0.18, 'sine', 0.09), 110);
    },
    discovery() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.35, 'triangle', 0.1), i * 120));
    },
    dock() {
      tone(180, 0.18, 'sine', 0.12, 90);
      setTimeout(() => tone(120, 0.25, 'sine', 0.1, 60), 120);
    },
    fuelAlarm() {
      tone(220, 0.25, 'sawtooth', 0.06, 160);
    },
    win() {
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((freq, i) => setTimeout(() => tone(freq, 0.4, 'triangle', 0.11), i * 150));
    },
    lose() {
      tone(392, 0.5, 'sine', 0.09, 196);
      setTimeout(() => tone(262, 0.8, 'sine', 0.09, 131), 350);
    },
    startThrust() {
      if (muted || thrustNodes) return;
      const ctx = ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.value = 52;
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      gain.gain.value = 0.035;
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start();
      thrustNodes = { osc, gain };
    },
    stopThrust() {
      if (!thrustNodes) return;
      const nodes = thrustNodes;
      thrustNodes = null;
      try {
        nodes.gain.gain.setTargetAtTime(0, nodes.osc.context.currentTime, 0.05);
        nodes.osc.stop(nodes.osc.context.currentTime + 0.2);
      } catch {
        // The context may already be gone; silence is silence.
      }
    },
  };
}
