export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private rumbleGain: GainNode | null = null;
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

  public updateAmbience(time: number, danger: number, powerRestored: boolean, playing: boolean) {
    if (!this.ctx || !this.droneGain || !this.sirenGain || !this.sirenOsc) return;
    const now = this.ctx.currentTime;
    const droneTarget = playing ? 0.14 + danger * 0.16 : 0.09;
    this.droneGain.gain.setTargetAtTime(droneTarget, now, 0.25);
    if (this.rumbleGain) {
      this.rumbleGain.gain.setTargetAtTime(playing ? 0.12 + danger * 0.08 : 0.07, now, 0.3);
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

  public playJumpscare() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const freqs = [72, 114, 198, 372, 622, 910, 1280];
    freqs.forEach((f) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.52, now + 0.95);
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
      osc.connect(g);
      this.route(g, 0.78);
      osc.start(now);
      osc.stop(now + 1.1);
    });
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
