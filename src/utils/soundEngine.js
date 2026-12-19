/**
 * AutoRaten Tactile UI Acoustic Engine (Web Audio API)
 * Pure procedural physical-modeling micro-acoustics:
 * - Knurled rotary dial detents (Porsche / B&O dial)
 * - Weighted two-stage cockpit switches
 * - Gallery hall lighting relay + warm chord
 * - Optical camera shutter (Leica-style dual curtain for photo lightbox)
 * - Capacitive ceramic tap (inputs & subtle controls)
 * - Velvet room navigation cue & concierge confirmation chords
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.whiteNoiseBuffer = null;
    this.lastHoverTime = 0;
    this.lastDetentTime = 0;
    this.lastTapTime = 0;
  }

  init() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -14;
      this.compressor.knee.value = 12;
      this.compressor.ratio.value = 4;
      this.compressor.attack.value = 0.003;
      this.compressor.release.value = 0.15;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.78;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this._buildNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _buildNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = sr;
    const white = this.ctx.createBuffer(1, len, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuffer = white;
  }

  /**
   * Knurled aluminum rotary dial detent (sliders, thumbnails, ruler clicks)
   */
  playRotaryDetent(ratio = 0.5) {
    const nowPerf = performance.now();
    if (nowPerf - this.lastDetentTime < 26) return;
    this.lastDetentTime = nowPerf;

    const ctx = this.init();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const t = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, ratio));

    const noise = ctx.createBufferSource();
    noise.buffer = this.whiteNoiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2450 + clamped * 850, t);
    bp.Q.setValueAtTime(6.0, t);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(0.13, t + 0.0012);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.011);

    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.compressor);
    noise.start(t);
    noise.stop(t + 0.015);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210 + clamped * 60, t);
    osc.frequency.exponentialRampToValueAtTime(88, t + 0.018);

    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.11, t);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.02);

    osc.connect(oGain);
    oGain.connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.024);
  }

  /**
   * Weighted two-stage cockpit toggle switch
   */
  playMechanicalSwitch(isOn = true) {
    const ctx = this.init();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const t = ctx.currentTime;

    const triggerClick = (offset, freq, amp) => {
      const n = ctx.createBufferSource();
      n.buffer = this.whiteNoiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(freq, t + offset);
      f.Q.setValueAtTime(4.2, t + offset);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.linearRampToValueAtTime(amp, t + offset + 0.001);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.012);

      n.connect(f);
      f.connect(g);
      g.connect(this.compressor);
      n.start(t + offset);
      n.stop(t + offset + 0.016);
    };

    triggerClick(0, isOn ? 1900 : 2200, 0.09);
    triggerClick(0.017, isOn ? 2850 : 1650, 0.14);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(isOn ? 320 : 410, t + 0.015);
    body.frequency.exponentialRampToValueAtTime(isOn ? 510 : 240, t + 0.055);

    const bGain = ctx.createGain();
    bGain.gain.setValueAtTime(0.055, t + 0.015);
    bGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);

    body.connect(bGain);
    bGain.connect(this.compressor);
    body.start(t + 0.015);
    body.stop(t + 0.065);
  }

  /**
   * Whisper-quiet velvet hover brush when entering artwork frames
   */
  playHoverBrush() {
    const nowPerf = performance.now();
    if (nowPerf - this.lastHoverTime < 130) return;
    this.lastHoverTime = nowPerf;

    const ctx = this.init();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const t = ctx.currentTime;

    const n = ctx.createBufferSource();
    n.buffer = this.whiteNoiseBuffer;

    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(3600, t);
    f.Q.setValueAtTime(7, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.028, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);

    n.connect(f);
    f.connect(g);
    g.connect(this.compressor);
    n.start(t);
    n.stop(t + 0.018);
  }

  /**
   * Subtle ceramic/glass capacitive tap (input focus, secondary links)
   */
  playSoftTap() {
    const nowPerf = performance.now();
    if (nowPerf - this.lastTapTime < 60) return;
    this.lastTapTime = nowPerf;

    const ctx = this.init();
    if (!ctx) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.016);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.055, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.019);

    osc.connect(g);
    g.connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.022);
  }

  /**
   * Optical dual-curtain camera shutter (opening/closing fullscreen photo lightbox)
   */
  playCameraShutter(isOpening = true) {
    const ctx = this.init();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const t = ctx.currentTime;

    const curtain = (offset, centerHz, q, amp, dur) => {
      const n = ctx.createBufferSource();
      n.buffer = this.whiteNoiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(centerHz, t + offset);
      f.Q.setValueAtTime(q, t + offset);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.linearRampToValueAtTime(amp, t + offset + 0.0012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + dur);

      n.connect(f);
      f.connect(g);
      g.connect(this.compressor);
      n.start(t + offset);
      n.stop(t + offset + dur + 0.005);
    };

    // First blade snap + second curtain damper
    curtain(0, isOpening ? 3200 : 2400, 3.8, 0.12, 0.014);
    curtain(0.026, isOpening ? 1850 : 1450, 4.5, 0.09, 0.018);

    // Subtle mechanical mirror thud
    const thud = ctx.createOscillator();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(175, t + 0.024);
    thud.frequency.exponentialRampToValueAtTime(72, t + 0.052);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.075, t + 0.024);
    tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.056);
    thud.connect(tg);
    tg.connect(this.compressor);
    thud.start(t + 0.024);
    thud.stop(t + 0.06);
  }

  /**
   * Velvet room transition cue (entering vehicle detail room or skipping hero to collection)
   */
  playRoomTransition() {
    const ctx = this.init();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const t = ctx.currentTime;

    // Soft brushed air glide
    const n = ctx.createBufferSource();
    n.buffer = this.whiteNoiseBuffer;

    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(480, t);
    f.frequency.exponentialRampToValueAtTime(1350, t + 0.14);
    f.Q.setValueAtTime(2.4, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.042, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    n.connect(f);
    f.connect(g);
    g.connect(this.compressor);
    n.start(t);
    n.stop(t + 0.18);

    // Warm subtle harmonic undertone
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(330, t + 0.15);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, t);
    og.gain.linearRampToValueAtTime(0.04, t + 0.03);
    og.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
    osc.connect(og);
    og.connect(this.compressor);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  /**
   * Gallery hall lighting relay + warm ambient acoustic swell (Day <-> Night)
   */
  playLightingRelay(toNight = true) {
    const ctx = this.init();
    if (!ctx) return;
    const t = ctx.currentTime;

    this.playMechanicalSwitch(!toNight);

    const freqs = toNight ? [110, 164.81, 220, 277.18] : [164.81, 246.94, 329.63, 415.3];
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(toNight ? 900 : 520, t);
    lp.frequency.exponentialRampToValueAtTime(toNight ? 340 : 1250, t + 0.75);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, t + 0.02);
    chordGain.gain.linearRampToValueAtTime(0.055, t + 0.16);
    chordGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);

    lp.connect(chordGain);
    chordGain.connect(this.compressor);

    freqs.forEach((hz, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(hz, t + 0.02);
      osc.connect(lp);
      osc.start(t + 0.02);
      osc.stop(t + 0.9);
    });
  }

  /**
   * Subtle two-note concierge chime (when sound is enabled or advisory modal opens)
   */
  playConciergeChime() {
    const ctx = this.init();
    if (!ctx) return;
    const t = ctx.currentTime;

    const notes = [
      { hz: 523.25, start: 0, dur: 0.24 },
      { hz: 659.25, start: 0.09, dur: 0.36 },
    ];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1500, t);
    lp.connect(this.compressor);

    notes.forEach(({ hz, start, dur }) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, t + start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + start);
      g.gain.linearRampToValueAtTime(0.065, t + start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);

      osc.connect(g);
      g.connect(lp);
      osc.start(t + start);
      osc.stop(t + start + dur + 0.02);
    });
  }

  /**
   * Warm 3-note concierge success resolution (when offer request succeeds)
   */
  playSuccessResolution() {
    const ctx = this.init();
    if (!ctx) return;
    const t = ctx.currentTime;

    const notes = [
      { hz: 440, start: 0, dur: 0.28 },
      { hz: 554.37, start: 0.085, dur: 0.32 },
      { hz: 659.25, start: 0.17, dur: 0.52 },
    ];

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1600, t);
    lp.connect(this.compressor);

    notes.forEach(({ hz, start, dur }) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hz, t + start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + start);
      g.gain.linearRampToValueAtTime(0.06, t + start + 0.016);
      g.gain.exponentialRampToValueAtTime(0.0001, t + start + dur);

      osc.connect(g);
      g.connect(lp);
      osc.start(t + start);
      osc.stop(t + start + dur + 0.03);
    });
  }
}

export const soundEngine = new SoundEngine();
