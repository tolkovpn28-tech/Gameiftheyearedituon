const AUDIO_BASE = '/assets/aistudio/';

const AUDIO_FILES = {
  // Russian cassette tape voiceovers (ElevenLabs)
  tape_1: 'ElevenLabs_2026-12-21T14_17_54_Nester_Surovy_-_Gravely_yet_Refined_pvc_s50_sim75_v4_fd72e96e.mp3',
  tape_2: 'ElevenLabs_2026-12-21T14_20_25_Mishka_Yaponcik_-_Odessa_Rogue_Charm_pvc_s50_sim75_v4_a26b94ff.mp3',
  tape_3: 'ElevenLabs_2026-12-21T14_22_14_Ivan_-_New_Year_Storyteller_pvc_s50_sim75_v4_9b64f57d.mp3',

  // Continuous ambience, music & siren loops
  ambMenu: 'ElevenLabs_audio_elevenlabs-music-v2-5_Haunting_lonely_2026-12-21T13_58_42_1ef9d08e.mp3',
  ambDark: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Deep_dark_ambie_2026-12-21T13_56_35_4f6081db.mp3',
  ambIndustrial: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Heavy_industria_2026-12-21T13_57_11_40d04aee.mp3',
  siren: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Old_Soviet_indu_2026-12-21T13_59_02_6f754ea5.mp3',

  // Distant industrial atmosphere one-shots
  distantClang: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Distant_heavy_i_2026-12-21T13_59_17_9f35966e.mp3',
  steamHiss: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_High_pressure_s_2026-12-21T13_59_38_cbed00db.mp3',
  structuralGroan: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Deep_eerie_stru_2026-12-21T14_00_02_5b8fde58.mp3',

  // Footsteps
  stepPlayer: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Single_rubber_w_2026-12-21T14_00_30_cc0fcea0.mp3',
  stepHeavy: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Single_heavy_fr_2026-12-21T14_00_57_2ef2efdd.mp3',
  stepDenis: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Single_heavy_me_2026-12-21T14_11_26_9d89d218.mp3',
  stepMonster: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Massive_towerin_2026-12-21T14_11_42_32a770b9.mp3',

  // Cutscene trench fall & physical recovery
  trenchGroan: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Heavy_steel_flo_2026-12-21T14_01_19_fc9f44f9.mp3',
  trenchCollapse: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Metal_bolts_sna_2026-12-21T14_01_53_3ce9b9c8.mp3',
  trenchImpact: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Heavy_human_bod_2026-12-21T14_03_00_59c1e9b8.mp3',
  wakeGroan: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Young_man_groan_2026-12-21T14_03_42_43484508.mp3',
  ladderClimb: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Hands_gripping__2026-12-21T14_04_14_93bbb597.mp3',

  // Props, doors, pickups & machinery
  tapeClick: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Heavy_mechanica_2026-12-21T14_04_49_8c24e345.mp3',
  lockerOpen: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Old_rusty_steel_2026-12-21T14_05_10_ade58a40.mp3',
  lockerClose: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Rusty_steel_loc_2026-12-21T14_05_29_515be6b9.mp3',
  pickupBattery: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Quick_subtle_ha_2026-12-21T14_05_44_7441e86b.mp3',
  boltClang: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Heavy_steel_hex_2026-12-21T14_06_05_ccb2f442.mp3',
  pickupFuse: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Heavy_ceramic_i_2026-12-21T14_06_23_34f5bd51.mp3',
  flashlightClick: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Clicking_a_heav_2026-12-21T14_06_41_b0f9fbdb.mp3',
  pickupNote: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Old_dry_paper_s_2026-12-21T14_08_23_dd193736.mp3',
  breakerSlam: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Massive_heavy_i_2026-12-21T14_08_44_7d27118b.mp3',
  powerWindup: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Vintage_Soviet__2026-12-21T14_09_09_3dce7eaf.mp3',
  spark: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Loud_short_elec_2026-12-21T14_09_35_63b506e1.mp3',

  // Heartbeat & motion radar
  heartbeat: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Single_deep_muf_2026-12-21T14_10_07_2903ea92.mp3',
  radarSoft: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Single_soft_ret_2026-12-21T14_10_48_b85dbfd5.mp3',
  radarTense: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Tense_high-pitc_2026-12-21T14_11_06_4f6cd8aa.mp3',

  // Horror, monster & jumpscare
  monsterGrowl: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Deep_guttural_m_2026-12-21T14_12_05_b69e5a96.mp3',
  spottedSting: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Sudden_terrifyi_2026-12-21T14_12_26_585a85d4.mp3',
  transformRoar: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Violent_monster_2026-12-21T14_12_44_e2af6c23.mp3',
  jumpscareSlam: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Brutal_loud_hor_2026-12-21T14_13_07_0ff883d1.mp3',
  jumpscareScream: 'ElevenLabs_audio_elevenlabs-sound-effects-v3_Extreme_terrify_2026-12-21T14_13_24_430fffb1.mp3',
} as const;

type AudioKey = keyof typeof AUDIO_FILES;
type LoopKey = 'ambMenu' | 'ambDark' | 'ambIndustrial' | 'siren';

// Priority order so menu music, dark ambience, footsteps, and intro cutscene cues are ready almost instantly
const PRELOAD_ORDER: AudioKey[] = [
  'ambMenu',
  'ambDark',
  'trenchGroan',
  'trenchCollapse',
  'trenchImpact',
  'wakeGroan',
  'ladderClimb',
  'stepPlayer',
  'stepHeavy',
  'flashlightClick',
  'tapeClick',
  'pickupFuse',
  'pickupBattery',
  'pickupNote',
  'lockerOpen',
  'lockerClose',
  'boltClang',
  'spark',
  'radarSoft',
  'radarTense',
  'heartbeat',
  'stepDenis',
  'stepMonster',
  'monsterGrowl',
  'spottedSting',
  'transformRoar',
  'jumpscareSlam',
  'jumpscareScream',
  'breakerSlam',
  'powerWindup',
  'ambIndustrial',
  'siren',
  'distantClang',
  'steamHiss',
  'structuralGroan',
  'tape_1',
  'tape_2',
  'tape_3',
];

interface LoopChannel {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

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

  private buffers = new Map<AudioKey, AudioBuffer>();
  private loading = new Map<AudioKey, Promise<AudioBuffer | null>>();
  private loops = new Map<LoopKey, LoopChannel>();
  private activeTapeSource: AudioBufferSourceNode | null = null;
  private activeTapeGain: GainNode | null = null;
  private activeTapeKey: AudioKey | null = null;
  private tapeToken = 0;

  private volume = 0.72;
  private voiceEnabled = true;
  private initialized = false;
  private disposed = false;
  private preloadStarted = false;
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
      data[i] = last * 2.2;
    }
    return buf;
  }

  public unlock() {
    this.disposed = false;
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.preloadStarted) {
        this.preloadAll();
      }
      return;
    }
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      const ctx = new AC();
      this.ctx = ctx;

      // Master bus + gentle compressor so loud scares hit HARD without clipping
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -9;
      comp.knee.value = 16;
      comp.ratio.value = 5;
      comp.connect(ctx.destination);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(comp);

      // Huge damp concrete Soviet factory-hall convolution reverb
      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(ctx, 2.5, 2.7);
      this.reverbGain = ctx.createGain();
      this.reverbGain.gain.value = 0.36;
      this.reverbNode.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(ctx, 2.5);

      // Procedural fallback drone (automatically faded out once ambDark sample finishes decoding)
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
      oscB.frequency.value = 41.85;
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

      this.droneGain.gain.value = 0.14;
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

      // Procedural fallback ventilation rumble
      const airSrc = ctx.createBufferSource();
      airSrc.buffer = this.noiseBuffer;
      airSrc.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = 140;
      airFilter.Q.value = 0.9;
      this.rumbleGain = ctx.createGain();
      this.rumbleGain.gain.value = 0.11;
      airSrc.connect(airFilter);
      airFilter.connect(this.rumbleGain);
      this.rumbleGain.connect(this.masterGain);
      airSrc.start();

      // Procedural fallback siren (replaced automatically once siren MP3 decodes)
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

      // Procedural fallback menu pad + wind (faded out once ambMenu MP3 decodes)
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
      this.preloadAll();
    } catch {
      // Ignore blocked audio contexts gracefully
    }
  }

  private preloadAll() {
    if (this.preloadStarted || !this.ctx) return;
    this.preloadStarted = true;
    // Load in gentle staggered batches so decoding doesn't spike frame time during startup
    const batchSize = 6;
    const loadBatch = (start: number) => {
      if (this.disposed || !this.ctx || start >= PRELOAD_ORDER.length) return;
      const slice = PRELOAD_ORDER.slice(start, start + batchSize);
      Promise.all(slice.map((key) => this.loadBuffer(key))).finally(() => {
        if (!this.disposed && start + batchSize < PRELOAD_ORDER.length) {
          window.setTimeout(() => loadBatch(start + batchSize), 60);
        }
      });
    };
    loadBatch(0);
  }

  private loadBuffer(key: AudioKey): Promise<AudioBuffer | null> {
    const existing = this.buffers.get(key);
    if (existing) return Promise.resolve(existing);
    const pending = this.loading.get(key);
    if (pending) return pending;
    const ctx = this.ctx;
    if (!ctx) return Promise.resolve(null);

    const url = AUDIO_BASE + AUDIO_FILES[key];
    const p = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((arr) => ctx.decodeAudioData(arr))
      .then((decoded) => {
        if (this.disposed) return null;
        this.buffers.set(key, decoded);
        if (key === 'ambMenu' || key === 'ambDark' || key === 'ambIndustrial' || key === 'siren') {
          this.ensureLoopStarted(key, decoded);
        }
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.loading.delete(key);
      });

    this.loading.set(key, p);
    return p;
  }

  private ensureLoopStarted(key: LoopKey, buffer: AudioBuffer) {
    if (!this.ctx || !this.masterGain || this.loops.has(key) || this.disposed) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.0;
    src.connect(gain);
    gain.connect(this.masterGain);
    if (this.reverbNode && key === 'siren') {
      const wg = this.ctx.createGain();
      wg.gain.value = 0.42;
      gain.connect(wg);
      wg.connect(this.reverbNode);
    }
    src.start(0);
    this.loops.set(key, { source: src, gain });
  }

  private route(node: AudioNode, wetAmount = 0.28) {
    if (!this.ctx || !this.masterGain) return;
    node.connect(this.masterGain);
    if (this.reverbNode && wetAmount > 0) {
      const wg = this.ctx.createGain();
      wg.gain.value = wetAmount;
      node.connect(wg);
      wg.connect(this.reverbNode);
    }
  }

  private playSample(
    key: AudioKey,
    opts?: {
      volume?: number;
      rate?: number;
      wet?: number;
      delay?: number;
      lowpassHz?: number;
      highpassHz?: number;
      bus?: AudioNode;
    },
  ): AudioBufferSourceNode | null {
    if (!this.ctx || !this.masterGain) return null;
    const buf = this.buffers.get(key);
    if (!buf) {
      void this.loadBuffer(key);
      return null;
    }

    const now = this.ctx.currentTime + (opts?.delay ?? 0);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = opts?.rate ?? 1;

    let tail: AudioNode = src;
    if (opts?.lowpassHz) {
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = opts.lowpassHz;
      tail.connect(lp);
      tail = lp;
    }
    if (opts?.highpassHz) {
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = opts.highpassHz;
      tail.connect(hp);
      tail = hp;
    }

    const g = this.ctx.createGain();
    g.gain.value = opts?.volume ?? 0.8;
    tail.connect(g);

    if (opts?.bus) {
      g.connect(opts.bus);
    } else {
      this.route(g, opts?.wet ?? 0.2);
    }

    src.start(now);
    return src;
  }

  public setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopTapeVoice();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  public setTapeDucked(ducked: boolean) {
    if (this.activeTapeGain && this.ctx) {
      this.activeTapeGain.gain.setTargetAtTime(ducked ? 0.22 : 1.0, this.ctx.currentTime, 0.1);
    }
  }

  public stopTapeVoice() {
    this.tapeToken++;
    if (this.activeTapeSource) {
      try {
        this.activeTapeSource.stop();
      } catch {
        // already stopped
      }
      this.activeTapeSource.disconnect();
      this.activeTapeSource = null;
    }
    if (this.activeTapeGain) {
      this.activeTapeGain.disconnect();
      this.activeTapeGain = null;
    }
    this.activeTapeKey = null;
  }

  public playTapeVoice(
    tapeId: string,
    fallbackTranscript: string,
    onDuration?: (seconds: number) => void,
  ) {
    this.stopTapeVoice();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (!this.voiceEnabled) return;

    const key: AudioKey | null =
      tapeId === 'tape_1' || tapeId === 'tape_2' || tapeId === 'tape_3' ? tapeId : null;
    if (!key) {
      this.speak(fallbackTranscript, 'Кассета');
      return;
    }

    const token = ++this.tapeToken;
    const startBuffer = (buf: AudioBuffer | null) => {
      if (token !== this.tapeToken || this.disposed || !this.voiceEnabled) return;
      if (!buf || !this.ctx || !this.masterGain) {
        this.speak(fallbackTranscript, 'Кассета');
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.value = 1.0;
      src.connect(gain);
      this.route(gain, 0.08);
      src.onended = () => {
        if (this.activeTapeSource === src) {
          this.activeTapeSource = null;
          this.activeTapeGain = null;
          this.activeTapeKey = null;
        }
      };
      this.activeTapeSource = src;
      this.activeTapeGain = gain;
      this.activeTapeKey = key;
      src.start(0);
      if (onDuration) onDuration(buf.duration + 0.6);
    };

    const cached = this.buffers.get(key);
    if (cached) {
      startBuffer(cached);
    } else {
      void this.loadBuffer(key).then(startBuffer);
    }
  }

  public getActiveTapeKey(): AudioKey | null {
    return this.activeTapeKey;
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

    const hasMenuSample = this.loops.has('ambMenu');
    const hasDarkSample = this.loops.has('ambDark');
    const hasIndSample = this.loops.has('ambIndustrial');
    const hasSirenSample = this.loops.has('siren');

    // Real ElevenLabs looping beds
    const menuLoop = this.loops.get('ambMenu');
    if (menuLoop) {
      menuLoop.gain.gain.setTargetAtTime(inMenu ? 0.48 : 0.0, now, 0.65);
    }

    const darkLoop = this.loops.get('ambDark');
    if (darkLoop) {
      const darkTarget = playing
        ? powerRestored
          ? 0.24 + danger * 0.2
          : 0.46 + danger * 0.24
        : inMenu
        ? 0.14
        : 0.28;
      darkLoop.gain.gain.setTargetAtTime(darkTarget, now, 0.45);
    }

    const indLoop = this.loops.get('ambIndustrial');
    if (indLoop) {
      const indTarget = playing
        ? powerRestored
          ? 0.42 + danger * 0.16
          : 0.09 + danger * 0.18
        : inMenu
        ? 0.0
        : powerRestored
        ? 0.18
        : 0.06;
      indLoop.gain.gain.setTargetAtTime(indTarget, now, 0.55);
    }

    const sirenLoop = this.loops.get('siren');
    if (sirenLoop) {
      const sirenTarget = powerRestored && playing ? 0.28 : powerRestored ? 0.1 : 0.0;
      sirenLoop.gain.gain.setTargetAtTime(sirenTarget, now, 0.35);
    }

    // Smoothly fade procedural fallbacks down once real samples are streaming
    const droneTarget = hasDarkSample
      ? 0.0
      : playing
      ? 0.14 + danger * 0.16
      : inMenu
      ? 0.095
      : 0.07;
    this.droneGain.gain.setTargetAtTime(droneTarget, now, 0.4);

    if (this.rumbleGain) {
      const rumbleTarget =
        hasDarkSample || hasIndSample
          ? 0.0
          : playing
          ? 0.12 + danger * 0.08
          : inMenu
          ? 0.085
          : 0.06;
      this.rumbleGain.gain.setTargetAtTime(rumbleTarget, now, 0.4);
    }

    if (this.menuPadGain) {
      this.menuPadGain.gain.setTargetAtTime(inMenu && !hasMenuSample ? 0.22 : 0.0, now, 0.65);
    }
    if (this.menuWindGain) {
      this.menuWindGain.gain.setTargetAtTime(inMenu && !hasMenuSample ? 0.16 : 0.0, now, 0.55);
    }

    if (powerRestored && playing && !hasSirenSample) {
      const wail = Math.sin(time * 2.4) * 0.5 + 0.5;
      this.sirenOsc.frequency.setTargetAtTime(320 + wail * 320, now, 0.05);
      const pulse = Math.sin(time * 1.35) > -0.2 ? 0.085 : 0.015;
      this.sirenGain.gain.setTargetAtTime(pulse, now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.2);
    }

    // Dynamic distance-based heavy heartbeat
    if (playing && danger > 0.2) {
      const interval = Math.max(0.36, 1.08 - danger * 0.7);
      if (time - this.lastHeartbeat >= interval) {
        this.lastHeartbeat = time;
        this.playHeartbeat(0.24 + danger * 0.52);
      }
    }

    // Random haunting factory sounds echoing through the vast hall
    if (playing && time >= this.nextAmbientSting) {
      this.nextAmbientSting = time + 8.5 + Math.random() * 12.5;
      const roll = Math.random();
      if (roll < 0.36) this.playDistantPipeClang();
      else if (roll < 0.68) this.playDistantSteamHiss();
      else this.playStructuralGroan();
    }
  }

  private playDistantPipeClang() {
    if (
      this.playSample('distantClang', {
        volume: 0.24 + Math.random() * 0.14,
        rate: 0.92 + Math.random() * 0.16,
        wet: 0.75,
        lowpassHz: 1800,
      })
    ) {
      return;
    }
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
      g.gain.setValueAtTime(idx === 0 ? 0.09 : 0.045, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.72 - idx * 0.14);
      osc.connect(g);
      this.route(g, 0.9);
      osc.start(now);
      osc.stop(now + 0.78);
    });
  }

  private playDistantSteamHiss() {
    if (
      this.playSample('steamHiss', {
        volume: 0.16 + Math.random() * 0.1,
        rate: 0.9 + Math.random() * 0.2,
        wet: 0.62,
        lowpassHz: 3200,
      })
    ) {
      return;
    }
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
    if (
      this.playSample('structuralGroan', {
        volume: 0.22 + Math.random() * 0.1,
        rate: 0.92 + Math.random() * 0.14,
        wet: 0.7,
      })
    ) {
      return;
    }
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
    const interval = hasThreat ? Math.max(0.6, 1.85 - danger * 1.15) : 3.1;
    if (time - this.lastPing < interval) return;
    this.lastPing = time;

    const tense = hasThreat && danger > 0.32;
    if (
      this.playSample(tense ? 'radarTense' : 'radarSoft', {
        volume: tense ? 0.2 + danger * 0.22 : 0.16,
        rate: tense ? 0.96 + danger * 0.14 : 0.98 + Math.random() * 0.05,
        wet: 0.14,
      })
    ) {
      return;
    }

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
    if (this.buffers.has('heartbeat')) {
      this.playSample('heartbeat', {
        volume: Math.min(0.95, strength * 0.95),
        rate: 1.0,
        wet: 0.08,
      });
      this.playSample('heartbeat', {
        volume: Math.min(0.85, strength * 0.72),
        rate: 0.88,
        wet: 0.08,
        delay: 0.19,
      });
      return;
    }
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

    if (isDenis) {
      const vol = Math.max(0.02, Math.min(0.88, proximity * (heavy ? 0.86 : 0.62)));
      const key: AudioKey = heavy ? 'stepMonster' : 'stepDenis';
      if (
        this.playSample(key, {
          volume: vol,
          rate: (heavy ? 0.9 : 0.95) + Math.random() * 0.12,
          wet: 0.45,
          lowpassHz: proximity < 0.4 ? 1400 : 3800,
        })
      ) {
        return;
      }
    } else {
      const key: AudioKey = heavy ? 'stepHeavy' : 'stepPlayer';
      if (
        this.playSample(key, {
          volume: heavy ? 0.46 : 0.34,
          rate: (heavy ? 1.0 : 0.94) + Math.random() * 0.12,
          wet: 0.16,
        })
      ) {
        return;
      }
    }

    // Procedural fallback if sample not decoded yet
    const now = this.ctx.currentTime;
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
  }

  public playSpottedSting() {
    if (this.playSample('spottedSting', { volume: 0.8, wet: 0.5 })) return;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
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
    if (
      this.playSample('flashlightClick', {
        volume: 0.65,
        rate: 0.96 + Math.random() * 0.08,
        wet: 0.08,
      })
    ) {
      return;
    }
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
    if (
      this.playSample(closing ? 'lockerClose' : 'lockerOpen', {
        volume: 0.72,
        rate: 0.96 + Math.random() * 0.08,
        wet: 0.4,
      })
    ) {
      return;
    }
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
    const key: AudioKey =
      kind === 'fuse' ? 'pickupFuse' : kind === 'battery' ? 'pickupBattery' : 'pickupNote';
    if (this.playSample(key, { volume: kind === 'note' ? 0.62 : 0.75, wet: 0.22 })) return;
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
    const playedSlam = this.playSample('breakerSlam', { volume: 0.92, wet: 0.5 });
    const playedWindup = this.playSample('powerWindup', { volume: 0.78, wet: 0.42, delay: 0.18 });
    if (playedSlam || playedWindup) return;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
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
  }

  public playSparkBurst(proximity: number) {
    if (!this.ctx || proximity < 0.08) return;
    if (
      this.playSample('spark', {
        volume: Math.min(0.68, 0.58 * proximity),
        rate: 0.9 + Math.random() * 0.24,
        wet: 0.32,
      })
    ) {
      return;
    }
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
    if (this.playSample('trenchGroan', { volume: 0.88, wet: 0.45 })) return;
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
    if (this.playSample('trenchCollapse', { volume: 0.95, wet: 0.5 })) return;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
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
  }

  public playTrenchImpact() {
    if (this.playSample('trenchImpact', { volume: 1.0, wet: 0.52 })) return;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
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

  public playWakeGroan(volume = 0.78) {
    this.playSample('wakeGroan', {
      volume,
      rate: 0.96 + Math.random() * 0.08,
      wet: 0.3,
    });
  }

  public playLadderClimb(volume = 0.82) {
    this.playSample('ladderClimb', {
      volume,
      rate: 0.96 + Math.random() * 0.08,
      wet: 0.38,
    });
  }

  private createDistortionCurve(amount = 42): Float32Array<ArrayBuffer> {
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
    this.stopTapeVoice();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const playedSlam = this.playSample('jumpscareSlam', {
      volume: isMonster ? 1.0 : 0.92,
      rate: isMonster ? 0.92 : 1.0,
      wet: 0.32,
    });
    const playedScream = this.playSample('jumpscareScream', {
      volume: isMonster ? 1.0 : 0.9,
      rate: isMonster ? 0.86 : 1.0,
      wet: 0.36,
      delay: 0.02,
    });

    if (playedSlam || playedScream) {
      // Subtle sub-bass chest punch layer underneath the real horror SFX
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(isMonster ? 96 : 118, now);
      sub.frequency.exponentialRampToValueAtTime(24, now + 0.5);
      subGain.gain.setValueAtTime(0.45, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      sub.connect(subGain);
      subGain.connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.7);
      return;
    }

    // Full procedural fallback if samples haven't decoded yet
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.createDistortionCurve(isMonster ? 68 : 48);
    shaper.oversample = '2x';
    const scareBus = ctx.createGain();
    scareBus.gain.setValueAtTime(0.95, now);
    scareBus.gain.exponentialRampToValueAtTime(0.001, now + 2.35);
    scareBus.connect(shaper);
    shaper.connect(this.masterGain);
    this.route(shaper, 0.65);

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

    const shriekFreqs = isMonster
      ? [69.3, 103.8, 196.0, 277.2, 415.3, 622.3, 932.3]
      : [82.4, 155.6, 233.1, 349.2, 587.3, 830.6, 1244.5];
    shriekFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 3 === 0 ? 'square' : 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.48, now + 1.5);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.55);
      osc.connect(g);
      g.connect(scareBus);
      osc.start(now);
      osc.stop(now + 1.6);
    });
  }

  public playTapeClick() {
    if (this.playSample('tapeClick', { volume: 0.76, wet: 0.14 })) return;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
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
  }

  public playBoltThrow() {
    if (
      this.playSample('pickupBattery', {
        volume: 0.44,
        rate: 1.28 + Math.random() * 0.12,
        wet: 0.18,
      })
    ) {
      return;
    }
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
    if (
      this.playSample('boltClang', {
        volume: Math.min(0.9, 0.72 * proximity),
        rate: 0.92 + Math.random() * 0.18,
        wet: 0.56,
      })
    ) {
      return;
    }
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
    if (
      this.playSample('monsterGrowl', {
        volume: Math.min(0.92, 0.8 * proximity),
        rate: 0.9 + Math.random() * 0.14,
        wet: 0.52,
      })
    ) {
      return;
    }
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
    this.stopTapeVoice();
    if (this.playSample('transformRoar', { volume: 1.0, wet: 0.6 })) return;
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
    // Skip robotic TTS when a real ElevenLabs cassette recording is already playing
    if (this.activeTapeSource) return;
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
    this.disposed = true;
    this.stopTapeVoice();
    for (const ch of this.loops.values()) {
      try {
        ch.source.stop();
      } catch {
        // already stopped
      }
      ch.source.disconnect();
      ch.gain.disconnect();
    }
    this.loops.clear();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.buffers.clear();
    this.loading.clear();
    this.initialized = false;
    this.preloadStarted = false;
  }
}
