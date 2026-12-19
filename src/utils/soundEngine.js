/**
 * AutoRaten Procedural Acoustic & Tactile Sound Engine (Web Audio API)
 * Zero external audio dependencies — pure physical-modeling synthesis for:
 * 1. Machined rotary detents, weighted switches, gallery lighting relays
 * 2. Multi-cylinder automotive engine start & rev acoustics (Flat-6, AMG V8, Exotic V8, Bentley GT)
 */

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.compressor = null;
    this.whiteNoiseBuffer = null;
    this.brownNoiseBuffer = null;
    this.lastHoverTime = 0;
    this.lastDetentTime = 0;
    this.activeEngineStop = null;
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
      this.compressor.release.value = 0.16;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.78;

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this._buildNoiseBuffers();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _buildNoiseBuffers() {
    const sr = this.ctx.sampleRate;
    const len = sr * 2;

    // White noise
    const white = this.ctx.createBuffer(1, len, sr);
    const wData = white.getChannelData(0);
    for (let i = 0; i < len; i++) {
      wData[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuffer = white;

    // Brown noise (rich low-end combustion air turbulence)
    const brown = this.ctx.createBuffer(1, len, sr);
    const bData = brown.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i++) {
      const whiteSample = Math.random() * 2 - 1;
      bData[i] = (lastOut + 0.028 * whiteSample) / 1.028;
      lastOut = bData[i];
      bData[i] *= 3.2;
    }
    this.brownNoiseBuffer = brown;
  }

  _makeSaturationCurve(amount = 24) {
    const n = 512;
    const curve = new Float32Array(n);
    const k = amount;
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      // Asymmetric tube/exhaust waveshaping (generates rich even & odd harmonics)
      curve[i] = ((1 + k / 100) * Math.tanh(x * (1 + k / 18) + 0.08)) / 1.15;
    }
    return curve;
  }

  /**
   * Knurled aluminum rotary dial detent (Porsche / Bentley cockpit dial)
   */
  playRotaryDetent(ratio = 0.5) {
    const nowPerf = performance.now();
    if (nowPerf - this.lastDetentTime < 26) return;
    this.lastDetentTime = nowPerf;

    const ctx = this.init();
    if (!ctx || !this.whiteNoiseBuffer) return;
    const t = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, ratio));

    // 1. Metallic tooth click (high-Q short noise impulse)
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

    // 2. Damped mechanical mass thud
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
   * Weighted cockpit toggle switch (two-stage contact + latch)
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

    // Subtle body resonance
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
   * Gallery hall lighting relay + warm ambient acoustic swell (Day <-> Night)
   */
  playLightingRelay(toNight = true) {
    const ctx = this.init();
    if (!ctx) return;
    const t = ctx.currentTime;

    this.playMechanicalSwitch(!toNight);

    // Velvet architectural chord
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
   * Subtle two-note concierge confirmation chime (when sound is enabled or modal opens)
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
   * Classify vehicle into authentic cylinder/exhaust acoustic profile
   */
  detectEngineProfile(carTitle = '', category = '') {
    const s = `${carTitle} ${category}`.toLowerCase();
    if (s.includes('porsche') || s.includes('911')) {
      return {
        id: 'flat6',
        label: '3.8L Twin-Turbo Flat-6 Boxer',
        ordersPerRev: 3, // 6-cyl 4-stroke = 3 firings/rev
        idleRpm: 880,
        flareRpm: 2750,
        peakRpm: 6500,
        crossPlaneBurble: 0.08,
        turboWhistle: 0.16,
        raspiness: 34,
        resonatorHz: 195,
      };
    }
    if (s.includes('bentley')) {
      const isSpeed = s.includes('speed');
      return {
        id: 'gt_w12',
        label: isSpeed ? '6.0L Twin-Turbo W12' : '4.0L Twin-Turbo V8 GT',
        ordersPerRev: isSpeed ? 6 : 4,
        idleRpm: 740,
        flareRpm: 2350,
        peakRpm: 5400,
        crossPlaneBurble: isSpeed ? 0.12 : 0.34,
        turboWhistle: 0.1,
        raspiness: 20,
        resonatorHz: 105,
      };
    }
    if (s.includes('mercedes') || s.includes('amg') || s.includes('maybach')) {
      return {
        id: 'amg_v8',
        label: '4.0L Handcrafted AMG V8 Biturbo',
        ordersPerRev: 4,
        idleRpm: 780,
        flareRpm: 2650,
        peakRpm: 5850,
        crossPlaneBurble: 0.62, // Signature uneven cross-plane V8 rumble!
        turboWhistle: 0.11,
        raspiness: 30,
        resonatorHz: 118,
      };
    }
    // Lamborghini Urus, Audi RS7, BMW M8, Aston Martin DBX
    return {
      id: 'super_v8',
      label: '4.0L High-Output Twin-Turbo V8',
      ordersPerRev: 4,
      idleRpm: 920,
      flareRpm: 2950,
      peakRpm: 6350,
      crossPlaneBurble: 0.44,
      turboWhistle: 0.14,
      raspiness: 38,
      resonatorHz: 148,
    };
  }

  stopEnginePreview() {
    if (this.activeEngineStop) {
      this.activeEngineStop();
      this.activeEngineStop = null;
    }
  }

  /**
   * 4.2-second procedural engine cold-start, idle lope, rev blip & exhaust crackle overrun
   */
  startEnginePreview({ title = '', category = '', onFrame, onComplete }) {
    this.stopEnginePreview();
    const ctx = this.init();
    if (!ctx || !this.brownNoiseBuffer || !this.whiteNoiseBuffer) {
      if (onComplete) onComplete();
      return () => {};
    }

    const profile = this.detectEngineProfile(title, category);
    const startTime = ctx.currentTime;
    const totalDuration = 4.25; // seconds
    let stopped = false;
    let rafId = null;

    // Engine bus
    const engineBus = ctx.createGain();
    engineBus.gain.setValueAtTime(0.0001, startTime);

    // Exhaust body resonator (chest punch)
    const bodyEq = ctx.createBiquadFilter();
    bodyEq.type = 'peaking';
    bodyEq.frequency.value = profile.resonatorHz;
    bodyEq.Q.value = 2.1;
    bodyEq.gain.value = 8.5;

    // Dynamic exhaust valve lowpass (opens wide under throttle!)
    const exhaustLp = ctx.createBiquadFilter();
    exhaustLp.type = 'lowpass';
    exhaustLp.frequency.value = 420;
    exhaustLp.Q.value = 1.3;

    // Tube/exhaust harmonic waveshaper
    const shaper = ctx.createWaveShaper();
    shaper.curve = this._makeSaturationCurve(profile.raspiness);
    shaper.oversample = '2x';

    shaper.connect(bodyEq);
    bodyEq.connect(exhaustLp);
    exhaustLp.connect(engineBus);
    engineBus.connect(this.compressor);

    // Primary firing order oscillator (sawtooth = sharp cylinder pressure pulse)
    const oscPrimary = ctx.createOscillator();
    oscPrimary.type = 'sawtooth';
    const gPrimary = ctx.createGain();
    gPrimary.gain.value = 0.34;
    oscPrimary.connect(gPrimary);
    gPrimary.connect(shaper);

    // Second cylinder bank (slightly detuned for spatial stereo/chorus richness)
    const oscBankB = ctx.createOscillator();
    oscBankB.type = 'sawtooth';
    const gBankB = ctx.createGain();
    gBankB.gain.value = 0.28;
    oscBankB.connect(gBankB);
    gBankB.connect(shaper);

    // Sub-order cross-plane V8 uneven firing burble (0.5x & 1.5x firing order)
    const oscSub = ctx.createOscillator();
    oscSub.type = 'triangle';
    const gSub = ctx.createGain();
    gSub.gain.value = 0.38 * profile.crossPlaneBurble;
    oscSub.connect(gSub);
    gSub.connect(shaper);

    const oscHalfOrder = ctx.createOscillator();
    oscHalfOrder.type = 'sawtooth';
    const gHalfOrder = ctx.createGain();
    gHalfOrder.gain.value = 0.22 * profile.crossPlaneBurble;
    oscHalfOrder.connect(gHalfOrder);
    gHalfOrder.connect(shaper);

    // Mechanical valvetrain / upper harmonic rasp (2x firing order)
    const oscHarm = ctx.createOscillator();
    oscHarm.type = 'square';
    const gHarm = ctx.createGain();
    gHarm.gain.value = 0.085;
    oscHarm.connect(gHarm);
    gHarm.connect(shaper);

    // Combustion gas rush (brown noise modulated through exhaust filter)
    const gasNoise = ctx.createBufferSource();
    gasNoise.buffer = this.brownNoiseBuffer;
    gasNoise.loop = true;
    const gGas = ctx.createGain();
    gGas.gain.value = 0.26;
    gasNoise.connect(gGas);
    gGas.connect(shaper);

    // Twin-turbocharger compressor whistle
    const turboNoise = ctx.createBufferSource();
    turboNoise.buffer = this.whiteNoiseBuffer;
    turboNoise.loop = true;
    const turboBp = ctx.createBiquadFilter();
    turboBp.type = 'bandpass';
    turboBp.frequency.value = 2100;
    turboBp.Q.value = 15;
    const gTurbo = ctx.createGain();
    gTurbo.gain.value = 0.0001;
    turboNoise.connect(turboBp);
    turboBp.connect(gTurbo);
    gTurbo.connect(engineBus);

    // Starter motor electric whine (only active 0.0 -> 0.42s)
    const starterOsc = ctx.createOscillator();
    starterOsc.type = 'triangle';
    starterOsc.frequency.setValueAtTime(760, startTime);
    starterOsc.frequency.linearRampToValueAtTime(940, startTime + 0.4);
    const gStarter = ctx.createGain();
    gStarter.gain.setValueAtTime(0.045, startTime);
    gStarter.gain.setValueAtTime(0.045, startTime + 0.38);
    gStarter.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.45);
    starterOsc.connect(gStarter);
    gStarter.connect(this.compressor);

    const allNodes = [
      oscPrimary,
      oscBankB,
      oscSub,
      oscHalfOrder,
      oscHarm,
      gasNoise,
      turboNoise,
      starterOsc,
    ];
    allNodes.forEach((n) => n.start(startTime));

    // Helper: fire a single exhaust overrun pop/crackle
    const triggerExhaustPop = (intensity = 0.22) => {
      if (stopped) return;
      const t = ctx.currentTime;
      const popNoise = ctx.createBufferSource();
      popNoise.buffer = this.brownNoiseBuffer;

      const popBp = ctx.createBiquadFilter();
      popBp.type = 'bandpass';
      popBp.frequency.setValueAtTime(125 + Math.random() * 140, t);
      popBp.Q.setValueAtTime(2.6, t);

      const popGain = ctx.createGain();
      popGain.gain.setValueAtTime(0.001, t);
      popGain.gain.linearRampToValueAtTime(intensity, t + 0.004);
      popGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055 + Math.random() * 0.035);

      popNoise.connect(popBp);
      popBp.connect(popGain);
      popGain.connect(this.compressor);
      popNoise.start(t);
      popNoise.stop(t + 0.11);
    };

    let lastPopCheck = 0;

    // 60 FPS physical parameter modulation loop
    const updateLoop = () => {
      if (stopped) return;
      const elapsed = ctx.currentTime - startTime;
      if (elapsed >= totalDuration) {
        cleanup(true);
        return;
      }

      let rpm = profile.idleRpm;
      let throttle = 0;
      let busAmp = 0.42;
      let phase = 'idle';

      if (elapsed < 0.42) {
        // 1. Starter motor cranking compression pulses
        phase = 'crank';
        const crankPulse = Math.sin(elapsed * Math.PI * 19);
        rpm = 250 + crankPulse * 45;
        busAmp = 0.14 + Math.max(0, crankPulse) * 0.14;
        throttle = 0.05;
      } else if (elapsed < 1.02) {
        // 2. Cold-start ignition catch & bark!
        phase = 'ignition';
        const p = (elapsed - 0.42) / 0.6;
        const flareCurve = Math.sin(Math.pow(p, 0.55) * Math.PI);
        rpm = profile.idleRpm + (profile.flareRpm - profile.idleRpm) * flareCurve;
        throttle = 0.72 * (1 - p * 0.5);
        busAmp = 0.54 - p * 0.1;
      } else if (elapsed < 1.72) {
        // 3. Settle into lumpy idle
        phase = 'idle';
        const lope =
          Math.sin(elapsed * 23) * 18 + Math.sin(elapsed * 37) * 11 * profile.crossPlaneBurble;
        rpm = profile.idleRpm + lope;
        throttle = 0.12;
        busAmp = 0.38;
      } else if (elapsed < 2.82) {
        // 4. Full throttle rev sweep!
        phase = 'rev';
        const p = (elapsed - 1.72) / 1.1;
        const eased = 1 - Math.pow(1 - p, 2.1);
        rpm = profile.idleRpm + (profile.peakRpm - profile.idleRpm) * eased;
        throttle = 0.95;
        busAmp = 0.44 + eased * 0.24;
      } else {
        // 5. Lift-off overrun, crackle pops & smooth fade-out
        phase = 'overrun';
        const p = (elapsed - 2.82) / (totalDuration - 2.82);
        const decay = Math.pow(1 - Math.min(1, p), 1.65);
        rpm = profile.idleRpm + (profile.peakRpm - profile.idleRpm) * decay;
        throttle = 0.08;
        const fadeOut = p > 0.72 ? 1 - (p - 0.72) / 0.28 : 1;
        busAmp = (0.34 + decay * 0.22) * Math.max(0, fadeOut);

        // Trigger authentic overrun exhaust burbles/pops between 2.88s and 3.65s
        if (elapsed > 2.88 && elapsed < 3.68 && elapsed - lastPopCheck > 0.095) {
          lastPopCheck = elapsed;
          if (Math.random() < 0.58) {
            triggerExhaustPop(0.13 + Math.random() * 0.14);
          }
        }
      }

      const f0 = Math.max(14, (rpm / 60) * profile.ordersPerRev);
      const tNow = ctx.currentTime;

      oscPrimary.frequency.setTargetAtTime(f0, tNow, 0.018);
      oscBankB.frequency.setTargetAtTime(f0 * 1.007, tNow, 0.018);
      oscSub.frequency.setTargetAtTime(f0 * 0.5, tNow, 0.02);
      oscHalfOrder.frequency.setTargetAtTime(f0 * 1.5, tNow, 0.02);
      oscHarm.frequency.setTargetAtTime(f0 * 2.0, tNow, 0.018);

      // Exhaust valve opens dynamically with RPM + throttle
      const rpmNorm = Math.max(0, Math.min(1, (rpm - profile.idleRpm) / (profile.peakRpm - profile.idleRpm)));
      const cutoff = 360 + rpmNorm * 2600 + throttle * 950;
      exhaustLp.frequency.setTargetAtTime(cutoff, tNow, 0.025);

      // Turbocharger boost spool
      const boost = Math.pow(rpmNorm, 1.4) * throttle * profile.turboWhistle;
      turboBp.frequency.setTargetAtTime(1900 + rpmNorm * 2700, tNow, 0.03);
      gTurbo.gain.setTargetAtTime(Math.max(0.0001, boost), tNow, 0.03);

      engineBus.gain.setTargetAtTime(Math.max(0.0001, busAmp), tNow, 0.022);

      if (onFrame) {
        onFrame({
          rpm: Math.round(rpm),
          maxRpm: profile.peakRpm,
          level: Math.min(1, rpmNorm * 0.75 + throttle * 0.25),
          phase,
          profileLabel: profile.label,
          progress: Math.min(1, elapsed / totalDuration),
        });
      }

      rafId = requestAnimationFrame(updateLoop);
    };

    const cleanup = (naturalEnd = false) => {
      if (stopped) return;
      stopped = true;
      if (rafId) cancelAnimationFrame(rafId);
      const tStop = ctx.currentTime;
      try {
        engineBus.gain.cancelScheduledValues(tStop);
        engineBus.gain.setTargetAtTime(0.0001, tStop, 0.035);
      } catch {
        // ignore
      }
      setTimeout(() => {
        allNodes.forEach((n) => {
          try {
            n.stop();
            n.disconnect();
          } catch {
            // ignore
          }
        });
        try {
          engineBus.disconnect();
        } catch {
          // ignore
        }
      }, 140);

      if (this.activeEngineStop === stopFn) {
        this.activeEngineStop = null;
      }
      if (onComplete) onComplete(naturalEnd);
    };

    const stopFn = () => cleanup(false);
    this.activeEngineStop = stopFn;
    rafId = requestAnimationFrame(updateLoop);
    return stopFn;
  }
}

export const soundEngine = new SoundEngine();
