export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private rumbleGain: GainNode | null = null;
  private menuPadGain: GainNode | null = null;
  private menuWindGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.72;
  private voiceEnabled = true;
  private initialized = false;
  private lastHeartbeat = 0;
  private lastPing = 0;
  private nextAmbientSting = 6.5;

  private createImpulseResponse(ctx: AudioContext, seconds = 2.6, decay = 2.8): AudioBuffer {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        // Slight metallic factory-hall early reflection comb coloration
        const early = i < rate * 0.045 && i % 420 < 40 ? 1.8 : 1.0;
        data[i] = (Math.random() * 2 - 1) * env * early * 0.55;
      }
    }
    return buffer;
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 2.0): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.08 * w) / 1.08;
      data[i] = last * 2.2; // warm industrial brown-ish noise
    }
    return buf;
  }

  public unlock() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC();
      this.ctx = ctx;

      // Master bus + gentle compressor so loud scares hit HARD without clipping
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.connect(ctx.destination);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(comp);

      // Huge damp concrete Soviet factory-hall convolution reverb
      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(ctx, 2.7, 2.6);
      this.reverbGain = ctx.createGain();
      this.reverbGain.gain.value = 0.42;
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(ctx, 2.5);

      // Layer 1: Deep detuned Soviet turbine sub-drone
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const oscSub = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      this.droneGain = ctx.createGain();

      oscA.type = 'sawtooth';
      oscA.frequency.value = 41.2;
      oscB.type = 'sawtooth';
      oscB.frequency.value = 41.85; // slow menacing phase beating!
      oscSub.type = 'sine';
      oscSub.frequency.value = 31.0;

      filter.type = 'lowpass';
      filter.frequency.value = 118;
      filter.Q.value = 2.4;

      lfo.type = 'sine';
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 42;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      this.droneGain.gain.value = 0.16;
      oscA.connect(filter);
      oscB.connect(filter);
      oscSub.connect(filter);
      filter.connect(this.droneGain);
      this.droneGain.connect(this.masterGain);
      this.droneGain.connect(this.reverbNode);
      oscA.start();
      oscB.start();
      oscSub.start();
      lfo.start();

      // Layer 2: Continuous heavy ventilation duct rumble noise bed
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = this.noiseBuffer;
      airSrc.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = 140;
      airFilter.Q.value = 0.9;
      this.rumbleGain = ctx.createGain();
      this.rumbleGain.gain.value = 0.14;
      airSrc.connect(airFilter);
      airFilter.connect(this.rumbleGain);
      this.rumbleGain.connect(this.masterGain);
      airSrc.start();

      // Layer 3: Alarm siren (silent until Phase 2 Substation power restoration)
      this.sirenOsc = ctx.createOscillator();
      this.sirenGain = ctx.createGain();
      this.sirenOsc.type = 'sawtooth';
      this.sirenOsc.frequency.value = 420;
      const sirenFilter = ctx.createBiquadFilter();
      sirenFilter.type = 'bandpass';
      sirenFilter.frequency.value = 680;
      sirenFilter.Q.value = 2.8;
      this.sirenGain.gain.value = 0.0;
      this.sirenOsc.connect(sirenFilter);
      sirenFilter.connect(this.sirenGain);
      this.sirenGain.connect(this.masterGain);
      this.sirenGain.connect(this.reverbNode);
      this.sirenOsc.start();

      // Layer 4: Haunting lonely menu soundscape (detuned minor-chord tape pad + howling outside wind)
      this.menuPadGain = ctx.createGain();
      this.menuPadGain.gain.value = 0.0;
      const padLp = ctx.createBiquadFilter();
      padLp.type = 'lowpass';
      padLp.frequency.value = 520;
      const padLfo = ctx.createOscillator();
      const padLfoG = ctx.createGain();
      padLfo.frequency.value = 0.09;
      padLfoG.gain.value = 180;
      padLfo.connect(padLfoG);
      padLfoG.connect(padLp.frequency);
      padLp.connect(this.menuPadGain);
      this.menuPadGain.connect(this.masterGain);
      this.menuPadGain.connect(this.reverbNode);
      padLfo.start();

      // Eerie A-minor/diminished lonely tape-warble chord (Soviet industrial ghost-station mood)
      [110.0, 130.81, 155.56, 220.6].forEach((f, idx) => {
        const po = ctx.createOscillator();
        const pg = ctx.createGain();
        po.type = idx % 2 === 0 ? 'triangle' : 'sine';
        po.frequency.value = f;
        pg.gain.value = idx === 0 ? 0.085 : idx === 3 ? 0.032 : 0.05;
        po.connect(pg);
        pg.connect(padLp);
        po.start();
      });

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = this.noiseBuffer;
      windSrc.loop = true;
      const windBp = ctx.createBiquadFilter();
      windBp.type = 'bandpass';
      windBp.frequency.value = 310;
      windBp.Q.value = 2.6;
      const windLfo = ctx.createOscillator();
      const windLfoG = ctx.createGain();
      windLfo.frequency.value = 0.075;
      windLfoG.gain.value = 165;
      windLfo.connect(windLfoG);
      windLfoG.connect(windBp.frequency);
      this.menuWindGain = ctx.createGain();
      this.menuWindGain.gain.value = 0.0;
      windSrc.connect(windBp);
      windBp.connect(this.menuWindGain);
      this.menuWindGain.connect(this.masterGain);
      this.menuWindGain.connect(this.reverbNode);
      windSrc.start();
      windLfo.start();

      this.initialized = true;
    } catch {
      // Ignore blocked audio contexts gracefully
    }
  }

  private route(node: AudioNode, wetAmount = 0.35) {
    if (!this.ctx || !this.masterGain) return;
    node.connect(this.masterGain);
    if (this.reverbNode && wetAmount > 0) {
      const wg = this.ctx.createGain();
      wg.gain.value = wetAmount;
      node.connect(wg);
      wg.connect(this.reverbNode);
    }
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }

  public updateAmbience(
    time: number,
    danger: number,
    powerRestored: boolean,
    playing: boolean,
    inMenu = false,
  ) {
    if (!this.ctx || !this.droneGain || !this.sirenGain || !this.sirenOsc) return;
    const now = this.ctx.currentTime;
    const droneTarget = playing ? 0.14 + danger * 0.16 : inMenu ? 0.095 : 0.07;
    this.droneGain.gain.setTargetAtTime(droneTarget, now, 0.35);
    if (this.rumbleGain) {
      this.rumbleGain.gain.setTargetAtTime(playing ? 0.12 + danger * 0.08 : inMenu ? 0.085 : 0.06, now, 0.35);
    }
    if (this.menuPadGain) {
      this.menuPadGain.gain.setTargetAtTime(inMenu ? 0.22 : 0.0, now, 0.65);
    }
    if (this.menuWindGain) {
      this.menuWindGain.gain.setTargetAtTime(inMenu ? 0.16 : 0.0, now, 0.55);
    }

    if (powerRestored && playing) {
      const wail = Math.sin(time * 2.4) * 0.5 + 0.5;
      this.sirenOsc.frequency.setTargetAtTime(320 + wail * 320, now, 0.05);
      const pulse = Math.sin(time * 1.35) > -0.2 ? 0.085 : 0.015;
      this.sirenGain.gain.setTargetAtTime(pulse, now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.2);
    }

    // Dynamic distance-based heavy heartbeat
    if (playing && danger > 0.2) {
      const interval = Math.max(0.34, 1.08 - danger * 0.72);
      if (time - this.lastHeartbeat >= interval) {
        this.lastHeartbeat = time;
        this.playHeartbeat(0.2 + danger * 0.45);
      }
    }

    // Random haunting factory sounds echoing through the vast hall
    if (playing && time >= this.nextAmbientSting) {
      this.nextAmbientSting = time + 7.5 + Math.random() * 11.0;
      const roll = Math.random();
      if (roll < 0.38) this.playDistantPipeClang();
      else if (roll < 0.7) this.playDistantSteamHiss();
      else this.playStructuralGroan();
    }
  }

  private playDistantPipeClang() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const base = 240 + Math.random() * 260;
    [1, 2.71, 4.13].forEach((mult, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(base * mult, now);
      osc.frequency.exponentialRampToValueAtTime(base * mult * 0.94, now + 0.65);
      g.gain.setValueAtTime((idx === 0 ? 0.09 : 0.045), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72 - idx * 0.14);
      osc.connect(g);
      this.route(g, 0.9);
      osc.start(now);
      osc.stop(now + 0.78);
    });
  }

  private playDistantSteamHiss() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1600 + Math.random() * 900, now);
    bp.Q.value = 1.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
    src.connect(bp);
    bp.connect(g);
    this.route(g, 0.75);
    src.start(now);
    src.stop(now + 1.65);
  }

  private playStructuralGroan() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const bp = this.ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(78 + Math.random() * 26, now);
    osc.frequency.linearRampToValueAtTime(48, now + 1.8);
    bp.type = 'bandpass';
    bp.frequency.value = 260;
    bp.Q.value = 5.5;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.0);
    osc.connect(bp);
    bp.connect(g);
    this.route(g, 0.95);
    osc.start(now);
    osc.stop(now + 2.1);
  }

  public maybePlayRadarPing(time: number, hasThreat: boolean, danger: number) {
    if (!this.ctx || !this.masterGain) return;
    const interval = hasThreat ? Math.max(0.55, 1.85 - danger * 1.2) : 2.9;
    if (time - this.lastPing < interval) return;
    this.lastPing = time;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hasThreat ? 1040 + danger * 340 : 710, now);
    osc.frequency.exponentialRampToValueAtTime(hasThreat ? 880 : 540, now + 0.14);
    g.gain.setValueAtTime(hasThreat ? 0.075 + danger * 0.075 : 0.028, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g);
    this.route(g, 0.18);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  private playHeartbeat(strength: number) {
    if (!this.ctx) return;
    const thump = (delay: number, gain: number, freq: number) => {
      if (!this.ctx) return;
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(26, t + 0.16);
      g.gain.setValueAtTime(gain, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
      osc.connect(g);
      this.route(g, 0.12);
      osc.start(t);
      osc.stop(t + 0.21);
    };
    thump(0, strength, 76);
    thump(0.19, strength * 0.72, 60);
  }

  public playFootstep(isDenis: boolean, proximity = 1, heavy = false) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Layer 1: Low-end concrete boot thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isDenis ? 'triangle' : 'sine';
    const base = isDenis ? (heavy ? 54 : 70) + Math.random() * 10 : 96 + Math.random() * 18;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(isDenis ? 22 : 34, now + (isDenis ? 0.16 : 0.08));

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = isDenis ? (heavy ? 185 : 220) : 340;

    const vol = isDenis
      ? Math.max(0, Math.min(0.48, proximity * (heavy ? 0.48 : 0.36)))
      : heavy
      ? 0.17
      : 0.1;
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isDenis ? 0.19 : 0.095));
    osc.connect(lp);
    lp.connect(g);
    this.route(g, isDenis ? 0.55 : 0.16);
    osc.start(now);
    osc.stop(now + 0.22);

    // Layer 2: Concrete gravel scuff / metallic plate clack
    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = isDenis ? 420 + Math.random() * 180 : 950 + Math.random() * 350;
      bp.Q.value = isDenis ? 2.2 : 1.5;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(vol * (isDenis ? 0.45 : 0.38), now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (isDenis ? 0.12 : 0.065));
      src.connect(bp);
      bp.connect(ng);
      this.route(ng, isDenis ? 0.45 : 0.1);
      src.start(now, Math.random() * 1.2, 0.14);
    }
  }

  public playSpottedSting() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Terrifying Alien: Isolation-style brassy horror horn swell + dissonant shriek
    [65.4, 130.8, 138.6, 277.2, 523.3].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      const lp = this.ctx.createBiquadFilter();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * (i % 2 === 0 ? 0.88 : 1.06), now + 1.1);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280, now);
      lp.frequency.exponentialRampToValueAtTime(1450, now + 0.14);
      lp.frequency.exponentialRampToValueAtTime(340, now + 1.15);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.09, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);
      osc.connect(lp);
      lp.connect(g);
      this.route(g, 0.82);
      osc.start(now);
      osc.stop(now + 1.3);
    });
  }

  public playFlashlightClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.024].forEach((d, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(idx === 0 ? 1750 : 980, now + d);
      osc.frequency.exponentialRampToValueAtTime(290, now + d + 0.028);
      g.gain.setValueAtTime(idx === 0 ? 0.16 : 0.09, now + d);
      g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.032);
      osc.connect(g);
      this.route(g, 0.08);
      osc.start(now + d);
      osc.stop(now + d + 0.04);
    });
  }

  public playLockerCreak(closing: boolean) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(closing ? 410 : 210, now);
    osc.frequency.linearRampToValueAtTime(closing ? 145 : 440, now + 0.34);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 610;
    filter.Q.value = 7.5;
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(filter);
    filter.connect(g);
    this.route(g, 0.65);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  public playPickup(kind: 'fuse' | 'battery' | 'note') {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = kind === 'fuse' ? [260, 390, 520] : kind === 'battery' ? [523, 784] : [280, 340];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const t = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = kind === 'note' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g);
      this.route(g, 0.28);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  public playBreakerClunk() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Massive steel switch slam
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    osc.connect(g);
    this.route(g, 0.8);
    osc.start(now);
    osc.stop(now + 0.55);

    // Rising Soviet transformer power-up hum
    const hum = this.ctx.createOscillator();
    const hg = this.ctx.createGain();
    hum.type = 'sawtooth';
    hum.frequency.setValueAtTime(52, now + 0.1);
    hum.frequency.exponentialRampToValueAtTime(220, now + 1.85);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    hg.gain.setValueAtTime(0.001, now + 0.1);
    hg.gain.linearRampToValueAtTime(0.16, now + 0.9);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 2.4);
    hum.connect(lp);
    lp.connect(hg);
    this.route(hg, 0.72);
    hum.start(now + 0.1);
    hum.stop(now + 2.5);
  }

  public playSparkBurst(proximity: number) {
    if (!this.ctx || proximity < 0.08) return;
    const now = this.ctx.currentTime;
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.11);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * (Math.random() > 0.3 ? 1 : 0.15);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2100;
    const g = this.ctx.createGain();
    g.gain.value = 0.16 * proximity;
    src.connect(filter);
    filter.connect(g);
    this.route(g, 0.45);
    src.start(now);
  }

  public playTrenchGroan() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(64, now + 0.95);
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(340, now);
    bp.Q.value = 6.0;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    osc.connect(bp);
    bp.connect(g);
    this.route(g, 0.65);
    osc.start(now);
    osc.stop(now + 1.1);
  }

  public playTrenchCollapse() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Heavy metallic shear snap + screech
    for (const [f0, f1, dur, vol] of [
      [620, 95, 0.36, 0.34],
      [210, 48, 0.55, 0.42],
    ] as const) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + dur);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.08);
      osc.connect(g);
      this.route(g, 0.78);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    }
    // Crashing steel grating debris burst
    const len = Math.floor(this.ctx.sampleRate * 0.58);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.35);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, now);
    bp.Q.value = 1.6;
    const ng = this.ctx.createGain();
    ng.gain.value = 0.42;
    src.connect(bp);
    bp.connect(ng);
    this.route(ng, 0.8);
    src.start(now);
  }

  public playTrenchImpact() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Heavy body + concrete slam
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.34);
    g.gain.setValueAtTime(0.62, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    osc.connect(g);
    this.route(g, 0.85);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  private createDistortionCurve(amount = 48): Float32Array<ArrayBuffer> {
    const n = 256;
    const buffer = new ArrayBuffer(n * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = ((Math.PI + amount) * x) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  public playJumpscare(isMonster = false) {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Dedicated soft-clipping overdrive bus so the jumpscare hits violently without digital crackle
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.createDistortionCurve(isMonster ? 68 : 48);
    shaper.oversample = '2x';
    const scareBus = ctx.createGain();
    scareBus.gain.setValueAtTime(0.95, now);
    scareBus.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
    scareBus.connect(shaper);
    shaper.connect(this.masterGain);
    this.route(shaper, 0.65);

    // 1. Massive sub-bass chest punch slam
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMonster ? 112 : 138, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.48);
    subGain.gain.setValueAtTime(0.95, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    sub.connect(subGain);
    subGain.connect(scareBus);
    sub.start(now);
    sub.stop(now + 0.78);

    // 2. Harsh white/brown noise blast transient (pure shock burst!)
    const blastLen = Math.floor(ctx.sampleRate * 0.95);
    const blastBuf = ctx.createBuffer(1, blastLen, ctx.sampleRate);
    const blastData = blastBuf.getChannelData(0);
    for (let i = 0; i < blastLen; i++) {
      const k = i / blastLen;
      const env = Math.pow(1 - k, 1.8);
      blastData[i] = (Math.random() * 2 - 1) * env;
    }
    const blast = ctx.createBufferSource();
    blast.buffer = blastBuf;
    const blastBp = ctx.createBiquadFilter();
    blastBp.type = 'bandpass';
    blastBp.frequency.setValueAtTime(1950, now);
    blastBp.frequency.exponentialRampToValueAtTime(420, now + 0.85);
    blastBp.Q.value = 1.1;
    const blastGain = ctx.createGain();
    blastGain.gain.setValueAtTime(0.75, now);
    blastGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    blast.connect(blastBp);
    blastBp.connect(blastGain);
    blastGain.connect(scareBus);
    blast.start(now);

    // 3. Brutal dissonant bowed-metal tritone & minor-second shriek chord
    const shriekFreqs = isMonster
      ? [69.3, 103.8, 196.0, 277.2, 415.3, 622.3, 932.3, 1396.9, 1864.7]
      : [82.4, 155.6, 233.1, 349.2, 587.3, 830.6, 1244.5, 1661.2];
    shriekFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const bp = ctx.createBiquadFilter();
      osc.type = idx % 3 === 0 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(f * (1 + (idx % 2 === 0 ? 0.04 : -0.03)), now);
      osc.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 1.14 : 0.62), now + 0.24);
      osc.frequency.exponentialRampToValueAtTime(f * 0.44, now + 1.55);
      bp.type = 'peaking';
      bp.frequency.setValueAtTime(1400, now);
      bp.gain.value = 6;
      const amp = idx < 2 ? 0.14 : idx < 5 ? 0.11 : 0.075;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.6);
      osc.connect(bp);
      bp.connect(g);
      g.connect(scareBus);
      osc.start(now);
      osc.stop(now + 1.68);
    });

    // 4. Secondary jarring metallic screech stab at +0.21s (double-shock!)
    const stabTime = now + 0.21;
    [311.1, 329.6, 659.3, 1318.5, 2180].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, stabTime);
      osc.frequency.exponentialRampToValueAtTime(f * 0.56, stabTime + 0.62);
      g.gain.setValueAtTime(0.001, stabTime);
      g.gain.linearRampToValueAtTime(0.11, stabTime + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, stabTime + 0.65);
      osc.connect(g);
      g.connect(scareBus);
      osc.start(stabTime);
      osc.stop(stabTime + 0.7);
    });

    // 5. Monstrous vocal/industrial roar growl swell underneath
    const roarA = ctx.createOscillator();
    const roarB = ctx.createOscillator();
    const roarLp = ctx.createBiquadFilter();
    const roarGain = ctx.createGain();
    roarA.type = 'sawtooth';
    roarB.type = 'square';
    roarA.frequency.setValueAtTime(isMonster ? 62 : 84, now);
    roarA.frequency.exponentialRampToValueAtTime(isMonster ? 32 : 46, now + 1.35);
    roarB.frequency.setValueAtTime(isMonster ? 44 : 61, now);
    roarB.frequency.exponentialRampToValueAtTime(24, now + 1.35);
    roarLp.type = 'lowpass';
    roarLp.frequency.setValueAtTime(480, now);
    roarLp.frequency.exponentialRampToValueAtTime(140, now + 1.35);
    roarGain.gain.setValueAtTime(0.45, now);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    roarA.connect(roarLp);
    roarB.connect(roarLp);
    roarLp.connect(roarGain);
    roarGain.connect(scareBus);
    roarA.start(now);
    roarB.start(now);
    roarA.stop(now + 1.5);
    roarB.stop(now + 1.5);

    // 6. High ringing tinnitus ear-whine tail fading into the death screen
    const ear = ctx.createOscillator();
    const earGain = ctx.createGain();
    ear.type = 'sine';
    ear.frequency.setValueAtTime(3450, now + 0.12);
    ear.frequency.exponentialRampToValueAtTime(2880, now + 2.25);
    earGain.gain.setValueAtTime(0.0001, now);
    earGain.gain.linearRampToValueAtTime(0.055, now + 0.35);
    earGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
    ear.connect(earGain);
    earGain.connect(this.masterGain);
    ear.start(now);
    ear.stop(now + 2.35);
  }

  public playTapeClick() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Heavy Soviet plastic cassette button clunk
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.065);
    g.gain.setValueAtTime(0.19, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    this.route(g, 0.18);
    osc.start(now);
    osc.stop(now + 0.09);

    // Motor spin-up whine
    const motor = this.ctx.createOscillator();
    const mg = this.ctx.createGain();
    motor.type = 'triangle';
    motor.frequency.setValueAtTime(180, now + 0.04);
    motor.frequency.exponentialRampToValueAtTime(420, now + 0.36);
    mg.gain.setValueAtTime(0.055, now + 0.04);
    mg.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    motor.connect(mg);
    this.route(mg, 0.12);
    motor.start(now + 0.04);
    motor.stop(now + 0.45);

    // Analog tape hiss lead-in
    const len = Math.floor(this.ctx.sampleRate * 0.48);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.min(1, i / (len * 0.15)) * (1 - i / len);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2600;
    bp.Q.value = 0.85;
    const hg = this.ctx.createGain();
    hg.gain.value = 0.11;
    src.connect(bp);
    bp.connect(hg);
    this.route(hg, 0.1);
    src.start(now + 0.05);
  }

  public playBoltThrow() {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(260, now + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    src.connect(filter);
    filter.connect(g);
    this.route(g, 0.25);
    src.start(now, 0, 0.16);
  }

  public playBoltClang(proximity = 1) {
    if (!this.ctx || proximity < 0.05) return;
    const now = this.ctx.currentTime;
    [1380, 2190, 3140, 4080].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 45, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.91, now + 0.5);
      const amp = (idx === 0 ? 0.19 : idx === 1 ? 0.12 : 0.055) * proximity;
      g.gain.setValueAtTime(amp, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55 - idx * 0.08);
      osc.connect(g);
      this.route(g, 0.85);
      osc.start(now);
      osc.stop(now + 0.6);
    });
  }

  public playMonsterGrowl(proximity: number) {
    if (!this.ctx || proximity < 0.12) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.setValueAtTime(56, now);
    osc.frequency.linearRampToValueAtTime(34, now + 0.85);
    osc2.frequency.setValueAtTime(42, now);
    osc2.frequency.linearRampToValueAtTime(29, now + 0.85);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 190;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18 * proximity, now + 0.18);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    this.route(g, 0.88);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.0);
    osc2.stop(now + 1.0);
  }

  public playTransformRoar() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [48, 72, 118, 174, 248, 360];
    freqs.forEach((f, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 0.5 : 1.8), now + 1.4);
      osc.frequency.exponentialRampToValueAtTime(f * 0.36, now + 2.8);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 680;
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.9);
      osc.connect(filter);
      filter.connect(g);
      this.route(g, 0.9);
      osc.start(now);
      osc.stop(now + 3.0);
    });
  }

  public speak(text: string, speaker: 'Денчик' | 'Монстр Денис' | 'Саня' | 'Кассета') {
    if (!this.voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ru-RU';
      const voices = window.speechSynthesis.getVoices();
      const ruVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ru'));
      if (ruVoice) utter.voice = ruVoice;
      if (speaker === 'Монстр Денис') {
        utter.pitch = 0.24;
        utter.rate = 0.72;
        utter.volume = Math.min(1, this.volume);
      } else if (speaker === 'Денчик') {
        utter.pitch = 0.78;
        utter.rate = 1.04;
        utter.volume = Math.min(1, this.volume * 0.96);
      } else if (speaker === 'Кассета') {
        utter.pitch = 0.94;
        utter.rate = 0.96;
        utter.volume = Math.min(1, this.volume * 0.9);
      } else {
        utter.pitch = 1.05;
        utter.rate = 1.1;
        utter.volume = Math.min(1, this.volume * 0.85);
      }
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis failure on headless browsers
    }
  }

  public dispose() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.initialized = false;
  }
}
