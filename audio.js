/**
 * Web Audio API synthesizer for warm sunset ambient music & soft terminal SFX
 * Pure code without external audio dependencies, works offline & 100% reliable
 */

class SoundController {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.ambientPlaying = false;
    this.masterGain = null;
    this.ambientGain = null;
  }

  init() {
    if (this.ctx) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.68, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.ambientGain = this.ctx.createGain();
    this.ambientGain.gain.setValueAtTime(0.32, this.ctx.currentTime);
    this.ambientGain.connect(this.masterGain);
  }

  // Soft muted typewriter tick
  playTypeSound() {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620 + Math.random() * 260, t);
      osc.frequency.exponentialRampToValueAtTime(95, t + 0.028);

      gain.gain.setValueAtTime(0.032, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.028);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.028);
    } catch (e) {}
  }

  // Warm sunset bell chime on milestone reveal
  playChime(note = 440.0) {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(note, t);

      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 1.4);
    } catch (e) {}
  }

  // Interactive UI tap
  playTap() {
    if (!this.ctx || this.isMuted) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, t);
      osc.frequency.exponentialRampToValueAtTime(659.25, t + 0.07);

      gain.gain.setValueAtTime(0.065, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

      osc.connect(gain);
      gain.connect(this.masterGain);

      osc.start(t);
      osc.stop(t + 0.07);
    } catch (e) {}
  }

  // Generative melancholic sunset lofi pad (Fmaj7 -> Em7 -> Dm9 -> Cmaj7)
  startAmbientMusic() {
    if (!this.ctx || this.ambientPlaying || this.isMuted) return;
    this.ambientPlaying = true;

    const chords = [
      [174.61, 220.00, 261.63, 329.63], // Fmaj7
      [164.81, 196.00, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.00, 329.63], // Dm9
      [130.81, 196.00, 246.94, 329.63]  // Cmaj7
    ];
    let chordIdx = 0;

    const playNextChord = () => {
      if (!this.ambientPlaying || !this.ctx) return;
      const now = this.ctx.currentTime;
      const chord = chords[chordIdx % chords.length];
      chordIdx++;

      chord.forEach(freq => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.036, now + 1.8);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 5.2);

        osc.connect(gain);
        gain.connect(this.ambientGain);

        osc.start(now);
        osc.stop(now + 5.4);
      });

      this.ambientTimer = setTimeout(playNextChord, 4600);
    };

    playNextChord();
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.68, this.ctx ? this.ctx.currentTime : 0);
    }
    return this.isMuted;
  }
}

export const sound = new SoundController();
