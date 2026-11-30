// audio.js — every sound is synthesized with WebAudio: no audio files, no
// network, just oscillators and filtered noise.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
    ensure() {
      if (!audio.ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return false;
        audio.ctx = new Ctor();
        audio.master = audio.ctx.createGain();
        audio.master.gain.value = 0.35;
        audio.master.connect(audio.ctx.destination);
      }
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return true;
    },
    tone(freq, dur, type, vol, slideTo) {
      if (!audio.ensure() || audio.muted) return;
      const t = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start(t);
      osc.stop(t + dur);
    },
    noise(dur, vol, filterFreq) {
      if (!audio.ensure() || audio.muted) return;
      const t = audio.ctx.currentTime;
      const len = Math.floor(audio.ctx.sampleRate * dur);
      const buf = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = audio.ctx.createBufferSource();
      src.buffer = buf;
      const filter = audio.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq || 1200;
      const gain = audio.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(audio.master);
      src.start(t);
    },
    chop() { audio.noise(0.09, 0.5, 900); audio.tone(180, 0.08, 'triangle', 0.25, 90); },
    pickup() { audio.tone(660, 0.09, 'sine', 0.22, 990); },
    craft() { audio.tone(523, 0.12, 'triangle', 0.22); setTimeout(() => audio.tone(784, 0.16, 'triangle', 0.22), 90); },
    eat() { audio.tone(300, 0.1, 'sine', 0.2, 420); },
    swing() { audio.noise(0.12, 0.25, 2400); },
    hit() { audio.noise(0.14, 0.45, 700); audio.tone(120, 0.12, 'square', 0.18, 60); },
    hurt() { audio.tone(220, 0.22, 'sawtooth', 0.22, 110); },
    growl() { audio.tone(70, 0.5, 'sawtooth', 0.16, 48); },
    fire() { audio.noise(0.5, 0.12, 500); },
    dawn() { audio.tone(392, 0.3, 'sine', 0.18, 523); setTimeout(() => audio.tone(523, 0.3, 'sine', 0.18, 659), 140); },
    death() { audio.tone(330, 0.7, 'triangle', 0.25, 55); },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
  };
  return audio;
}
