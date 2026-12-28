import { assetUrl } from './assetUrl';

const AUDIO_BASE = assetUrl('assets/aistudio/');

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

  // Саня (Omin - Simple guy)
  sanya_shout_1: 'ElevenLabs_2026-12-21T15_28_22_Omin_-_Simple_guy_pvc_s50_sim75_v4_381e4e7d.mp3',
  sanya_shout_2: 'ElevenLabs_2026-12-21T15_29_05_Omin_-_Simple_guy_pvc_s50_sim75_v4_2cb44d68.mp3',
  sanya_shout_3: 'ElevenLabs_2026-12-21T15_29_34_Omin_-_Simple_guy_pvc_s50_sim75_v4_34f7288a.mp3',
  sanya_shout_4: 'ElevenLabs_2026-12-21T15_30_38_Omin_-_Simple_guy_pvc_s50_sim75_v4_063304e8.mp3',
  sanya_diary: 'ElevenLabs_2026-12-21T15_31_30_Omin_-_Simple_guy_pvc_s50_sim75_v4_0a38fde7.mp3',

  // Денчик — человек (Dr. Neuro)
  denis_intro_1: 'ElevenLabs_2026-12-21T15_32_28_Dr._Neuro_pvc_s50_sim75_v4_81c46a42.mp3',
  denis_intro_2: 'ElevenLabs_2026-12-21T15_33_08_Dr._Neuro_pvc_s50_sim75_v4_6dfc92a2.mp3',
  denis_skip: 'ElevenLabs_2026-12-21T15_34_18_Dr._Neuro_pvc_s50_sim75_v4_3172717c.mp3',
  denis_patrol_1: 'ElevenLabs_2026-12-21T15_35_07_Dr._Neuro_pvc_s50_sim75_v4_e427deed.mp3',
  denis_patrol_2: 'ElevenLabs_2026-12-21T15_35_53_Dr._Neuro_pvc_s50_sim75_v4_b0fc1946.mp3',
  denis_patrol_3: 'ElevenLabs_2026-12-21T15_36_28_Dr._Neuro_pvc_s50_sim75_v4_0c63be11.mp3',
  denis_patrol_4: 'ElevenLabs_2026-12-21T15_37_20_Dr._Neuro_pvc_s50_sim75_v4_779dcc2e.mp3',
  denis_patrol_5: 'ElevenLabs_2026-12-21T15_37_44_Dr._Neuro_pvc_s50_sim75_v4_9a4d0a22.mp3',
  denis_patrol_6: 'ElevenLabs_2026-12-21T15_38_09_Dr._Neuro_pvc_s50_sim75_v4_2292a609.mp3',
  denis_inv_1: 'ElevenLabs_2026-12-21T15_38_34_Dr._Neuro_pvc_s50_sim75_v4_272b5c4b.mp3',
  denis_inv_2: 'ElevenLabs_2026-12-21T15_39_05_Dr._Neuro_pvc_s50_sim75_v4_bd9f810b.mp3',
  denis_inv_3: 'ElevenLabs_2026-12-21T15_39_32_Dr._Neuro_pvc_s50_sim75_v4_1e9e6bc7.mp3',
  denis_inv_4: 'ElevenLabs_2026-12-21T15_40_02_Dr._Neuro_pvc_s50_sim75_v4_15cf6898.mp3',
  denis_hunt_1: 'ElevenLabs_2026-12-21T15_40_38_Dr._Neuro_pvc_s50_sim75_v4_f103b2fa.mp3',
  denis_hunt_2: 'ElevenLabs_2026-12-21T15_41_04_Dr._Neuro_pvc_s50_sim75_v4_37c40901.mp3',
  denis_hunt_3: 'ElevenLabs_2026-12-21T15_41_31_Dr._Neuro_pvc_s50_sim75_v4_6c8d0753.mp3',
  denis_hunt_4: 'ElevenLabs_2026-12-21T15_41_52_Dr._Neuro_pvc_s50_sim75_v4_988c6bc6.mp3',
  denis_search_1: 'ElevenLabs_2026-12-21T15_42_20_Dr._Neuro_pvc_s50_sim75_v4_f8a28745.mp3',
  denis_search_2: 'ElevenLabs_2026-12-21T15_42_50_Dr._Neuro_pvc_s50_sim75_v4_e1ebcb15.mp3',
  denis_search_3: 'ElevenLabs_2026-12-21T15_43_24_Dr._Neuro_pvc_s50_sim75_v4_519b6ae2.mp3',
  denis_power_on: 'ElevenLabs_2026-12-21T15_44_15_Dr._Neuro_pvc_s50_sim75_v4_4eaf466a.mp3',
  denis_caught: 'ElevenLabs_2026-12-21T15_44_53_Dr._Neuro_pvc_s50_sim75_v4_6965fd01.mp3',

  // Монстр Денис (Azrak - Menacing Monster)
  monster_transform: 'ElevenLabs_2026-12-21T15_45_50_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_c348809b.mp3',
  monster_patrol_1: 'ElevenLabs_2026-12-21T15_46_13_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_4a5f710b.mp3',
  monster_patrol_2: 'ElevenLabs_2026-12-21T15_46_40_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_69f7b054.mp3',
  monster_patrol_3: 'ElevenLabs_2026-12-21T15_47_05_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_8f9fe2b7.mp3',
  monster_hunt_1: 'ElevenLabs_2026-12-21T15_48_13_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_5fbfb7b2.mp3',
  monster_hunt_2: 'ElevenLabs_2026-12-21T15_48_36_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_d7e465d3.mp3',
  monster_hunt_3: 'ElevenLabs_2026-12-21T15_48_59_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_46c7895b.mp3',
  monster_power_on: 'ElevenLabs_2026-12-21T15_49_35_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_55f93daa.mp3',
  monster_caught: 'ElevenLabs_2026-12-21T15_50_11_Azrak_-_Menacing_Monster_pvc_s50_sim75_v4_4c262a2f.mp3',
} as const;

type AudioKey = keyof typeof AUDIO_FILES;
type LoopKey = 'ambMenu' | 'ambDark' | 'ambIndustrial' | 'siren';

type VoiceSpeaker = 'Денчик' | 'Монстр Денис' | 'Саня';

const VOICE_TEXT_TO_KEY: Record<VoiceSpeaker, Record<string, AudioKey>> = {
  'Саня': {
    'Денчик, отвали от завода, псих долбаный!': 'sanya_shout_1',
    'Да пошёл ты нахрен, я щас щиток врублю и свалю!': 'sanya_shout_2',
    'Эй, я вообще приехал трубы чинить, а не бегать от дебила!': 'sanya_shout_3',
    'Гляди, Денчик, у тебя каска сползла! (да пошёл ты)': 'sanya_shout_4',
    'Я просто приехал в ночную спасти наш родной завод... Никогда больше не буду брать смены по объявлению в газете. Пора включить свет и разобраться, что тут происходит на самом деле.':
      'sanya_diary',
  },
  'Денчик': {
    'Очнулся, Саня? Значит, не зря я эту канаву готовил.': 'denis_intro_1',
    'Смена ещё не закрыта. Попробуешь сбежать — найду.': 'denis_intro_2',
    'Саня-а-а... Зря ты приехал. Смена сегодня будет последней.': 'denis_skip',
    'Саня-а-а... Зря ты вообще через эту проходную зашёл.': 'denis_patrol_1',
    'Вылезай, хрен ли ты по углам щемишься? Я всё равно каждый шкаф вскрою.': 'denis_patrol_2',
    'Смена у тебя сегодня, Саня, одна — и она, походу, последняя.': 'denis_patrol_3',
    'Я эту срань всю ночь сторожу. Чё молчишь, ссыкотно?': 'denis_patrol_4',
    'Ты думаешь, в темноте тебя не видно? Я тебя по дыханию найду.': 'denis_patrol_5',
    'Ох, Саня... Знал бы ты, что с прошлым слесарем тут случилось.': 'denis_patrol_6',
    'Эй! Кто там гремит, как ведро с болтами? А ну выйди на свет!': 'denis_inv_1',
    'Чё за херня там брякнула?! Я щас туда зайду — мало не покажется!': 'denis_inv_2',
    'Опа, крыса спалилась! Не дёргайся, я уже рядом.': 'denis_inv_3',
    'Слышал я тебя! Щас проверю, кто тут самый смелый.': 'denis_inv_4',
    'А-НУ СТОЯТЬ, САША! КУДА ПОПЁР?!': 'denis_hunt_1',
    'НЕ УЙДЁШЬ! ЗАВОД ЗАПЕРТ, ТЫ МОЙ!': 'denis_hunt_2',
    'ПОПАЛСЯ, ГАДЁНЫШ! ДЕРЖИСЬ ЗА ЖОПУ!': 'denis_hunt_3',
    'СЮДА ИДИ, САНЯ! ХВАТИТ БЕГАТЬ!': 'denis_hunt_4',
    'Свалил, гад... Ну ничего, у меня времени до утра.': 'denis_search_1',
    'В шкафу сидишь, да? Дыши тише, а то дверцу с петель сорву.': 'denis_search_2',
    'Чёрт, куда он делся... Я весь этот цех вверх дном переверну!': 'denis_search_3',
    'ТЫ ВСЁ-ТАКИ ВРУБИЛ ПОДСТАНЦИЮ?! НУ ВСЁ, САША, ТЕБЕ ХАНА — НЕ УЙДЁШЬ!': 'denis_power_on',
    'Попался, Саня! Кричи сколько влезет — с этого завода живым никто не уходит.': 'denis_caught',
  },
  'Монстр Денис': {
    'ИДИ СЮДА, САНЯ! РАЗОРВУ!': 'monster_transform',
    'С-С-САНЯ... ТЕПЕРЬ ТВОИ КОСТИ ХРУСТНУТ ПЕРВЫМИ...': 'monster_patrol_1',
    'ГДЕ ТЫ, МРАЗЬ... Я ЧУЮ, КАК ТЫ ТРЯСЁШЬСЯ...': 'monster_patrol_2',
    'З-ЗАВОД СДОХ... И ТЫ... СДОХНЕШЬ ВМЕСТЕ С НИМ...': 'monster_patrol_3',
    'С-С-САША-А-А! РАЗОРВУ!': 'monster_hunt_1',
    'ИДИ СЮДА, СУКА, НЕ СБЕЖИШЬ!': 'monster_hunt_2',
    'БЕГИ, САНЯ, БЕГИ! ВСЁ РАВНО ПОРВУ!': 'monster_hunt_3',
    'ТЫ ВСЁ-ТАКИ ВРУБИЛ ПОДСТАНЦИЮ?! НУ ВСЁ, САША, ТЕБЕ ХАНА — НЕ УЙДЁШЬ!': 'monster_power_on',
    'С-САНЯ... КОНЕЦ СМЕНЫ. ТЕПЕРЬ ТЫ ОСТАНЕШЬСЯ ЗДЕСЬ НАВСЕГДА...': 'monster_caught',
  },
};

// Priority order so menu music, dark ambience, footsteps, and intro cutscene cues are ready almost instantly
const PRELOAD_ORDER: AudioKey[] = [
  'ambMenu',
  'ambDark',
  'trenchGroan',
  'trenchCollapse',
  'trenchImpact',
  'wakeGroan',
  'ladderClimb',
  'denis_intro_1',
  'denis_intro_2',
  'denis_skip',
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
  'sanya_shout_1',
  'sanya_shout_2',
  'sanya_shout_3',
  'sanya_shout_4',
  'sanya_diary',
  'denis_patrol_1',
  'denis_patrol_2',
  'denis_patrol_3',
  'denis_patrol_4',
  'denis_patrol_5',
  'denis_patrol_6',
  'denis_inv_1',
  'denis_inv_2',
  'denis_inv_3',
  'denis_inv_4',
  'denis_hunt_1',
  'denis_hunt_2',
  'denis_hunt_3',
  'denis_hunt_4',
  'denis_search_1',
  'denis_search_2',
  'denis_search_3',
  'denis_power_on',
  'denis_caught',
  'monster_transform',
  'monster_patrol_1',
  'monster_patrol_2',
  'monster_patrol_3',
  'monster_hunt_1',
  'monster_hunt_2',
  'monster_hunt_3',
  'monster_power_on',
  'monster_caught',
];

interface LoopChannel {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private scareBus: GainNode | null = null;
  private scareGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbFilter: BiquadFilterNode | null = null;
  private reverbGain: GainNode | null = null;
  private voiceReverbNode: ConvolverNode | null = null;
  private voiceReverbGain: GainNode | null = null;
  private voiceEchoIn: GainNode | null = null;
  private voiceEchoOut: GainNode | null = null;
  private currentAcousticSpace: 'locker' | 'tight' | 'room' | 'hall' | null = null;
  private droneGain: GainNode | null = null;
  private rumbleGain: GainNode | null = null;
  private menuPadGain: GainNode | null = null;
  private menuWindGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private preloadTimers: number[] = [];
  private systemMuted = false;

  private buffers = new Map<AudioKey, AudioBuffer>();
  private loading = new Map<AudioKey, Promise<AudioBuffer | null>>();
  private loops = new Map<LoopKey, LoopChannel>();
  private lastLoopTargets = new Map<string, number>();

  // Dedicated seamless-looping menu music player (prevents 120s seam drop,
  // 60Hz setTargetAtTime zippering, and fallback synth/piano clash)
  private menuBusGain: GainNode | null = null;
  private menuActiveSources: Array<{ src: AudioBufferSourceNode; gain: GainNode }> = [];
  private menuCrossfadeTimer: number | null = null;
  private menuDesired = false;
  private menuPlaying = false;
  private menuFailed = false;
  private menuToken = 0;

  private activeTapeSource: AudioBufferSourceNode | null = null;
  private activeTapeNoise: AudioBufferSourceNode | null = null;
  private activeTapeGain: GainNode | null = null;
  private activeTapeKey: AudioKey | null = null;
  private tapeToken = 0;

  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeVoiceGain: GainNode | null = null;
  private activeVoiceKey: AudioKey | null = null;
  private voiceToken = 0;

  private activeClickSource: AudioBufferSourceNode | null = null;
  private activeClickOscs: OscillatorNode[] = [];
  private lastFlashlightClickMs = 0;
  private lastUiSoundMs = 0;
  private lastUiTickMs = 0;

  private activePlayerStepSource: AudioBufferSourceNode | null = null;
  private activePlayerStepGain: GainNode | null = null;

  private volume = 0.72;
  private ambienceVolume = 1.0;
  private voiceEnabled = true;
  private radarPingEnabled = true;
  private heartbeatEnabled = true;
  private initialized = false;
  private disposed = false;
  private preloadStarted = false;
  private lastHeartbeat = 0;
  private lastPing = 0;
  private nextAmbientSting = 6.5;

  private createImpulseResponse(
    ctx: AudioContext,
    seconds = 2.6,
    decay = 2.8,
    metallic = false,
  ): AudioBuffer {
    const rate = ctx.sampleRate;
    const len = Math.floor(rate * seconds);
    const buffer = ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, decay);
        // Strong discrete early wall reflections so the concrete steel hall reads unmistakably
        let refl = 1.0;
        if (metallic) {
          const ms = (i / rate) * 1000;
          if (
            (ms > 34 && ms < 39) ||
            (ms > 79 && ms < 86) ||
            (ms > 132 && ms < 141) ||
            (ms > 205 && ms < 216) ||
            (ms > 290 && ms < 302)
          ) {
            refl = 2.8;
          }
        } else if (i < rate * 0.045 && i % 420 < 40) {
          refl = 1.8;
        }
        const white = Math.random() * 2 - 1;
        // Slightly darken tail over time just like concrete walls absorbing highs
        const alpha = metallic ? Math.max(0.18, 0.72 - t * 0.48) : 1.0;
        lp = lp + alpha * (white - lp);
        data[i] = lp * env * refl * (metallic ? 0.85 : 0.55);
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
      if (this.ctx && this.ctx.state === 'suspended' && !this.systemMuted) {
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

      // Master bus + gentle compressor so normal audio stays balanced & crisp
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -9;
      comp.knee.value = 16;
      comp.ratio.value = 5;
      comp.connect(ctx.destination);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(comp);

      // Dedicated HOT jumpscare bus (soft saturation + tight brickwall limiter)
      // so scares & camera slaps hit MASSIVELY louder and punchier than ambience!
      const scareLimiter = ctx.createDynamicsCompressor();
      scareLimiter.threshold.value = -2.2;
      scareLimiter.knee.value = 3;
      scareLimiter.ratio.value = 20;
      scareLimiter.attack.value = 0.001;
      scareLimiter.release.value = 0.14;
      scareLimiter.connect(ctx.destination);

      const scareClip = ctx.createWaveShaper();
      scareClip.curve = this.createDistortionCurve(14);
      scareClip.oversample = '2x';
      scareClip.connect(scareLimiter);

      this.scareGain = ctx.createGain();
      this.scareGain.gain.value = Math.min(1.57, this.volume * 1.32);
      this.scareGain.connect(scareClip);

      this.scareBus = ctx.createGain();
      this.scareBus.gain.value = 1.0;
      this.scareBus.connect(this.scareGain);

      // Huge damp concrete Soviet factory-hall convolution reverb (for SFX, shaped dynamically per zone)
      this.reverbNode = ctx.createConvolver();
      this.reverbNode.buffer = this.createImpulseResponse(ctx, 2.5, 2.7, false);
      this.reverbFilter = ctx.createBiquadFilter();
      this.reverbFilter.type = 'lowpass';
      this.reverbFilter.frequency.value = 4200;
      this.reverbGain = ctx.createGain();
      this.reverbGain.gain.value = 0.42;
      this.reverbNode.connect(this.reverbFilter);
      this.reverbFilter.connect(this.reverbGain);
      this.reverbGain.connect(this.masterGain);

      // Subtle industrial steel-hall acoustics for VOICES (natural space, zero muddy wash!)
      this.voiceReverbNode = ctx.createConvolver();
      this.voiceReverbNode.buffer = this.createImpulseResponse(ctx, 1.85, 2.9, true);
      const voiceRevLp = ctx.createBiquadFilter();
      voiceRevLp.type = 'lowpass';
      voiceRevLp.frequency.value = 3800;
      const voiceRevHp = ctx.createBiquadFilter();
      voiceRevHp.type = 'highpass';
      voiceRevHp.frequency.value = 260;
      this.voiceReverbGain = ctx.createGain();
      this.voiceReverbGain.gain.value = 0.36;
      this.voiceReverbNode.connect(voiceRevHp);
      voiceRevHp.connect(voiceRevLp);
      voiceRevLp.connect(this.voiceReverbGain);
      this.voiceReverbGain.connect(this.masterGain);

      // Gentle single-bounce slapback echo so words stay crystal clear inside the hall
      this.voiceEchoIn = ctx.createGain();
      this.voiceEchoIn.gain.value = 1.0;
      this.voiceEchoOut = ctx.createGain();
      this.voiceEchoOut.gain.value = 0.2;
      this.voiceEchoOut.connect(this.masterGain);

      const delayL = ctx.createDelay(1.0);
      delayL.delayTime.value = 0.165;
      const delayR = ctx.createDelay(1.0);
      delayR.delayTime.value = 0.255;

      const echoLpL = ctx.createBiquadFilter();
      echoLpL.type = 'lowpass';
      echoLpL.frequency.value = 2400;
      const echoLpR = ctx.createBiquadFilter();
      echoLpR.type = 'lowpass';
      echoLpR.frequency.value = 2100;

      const echoHp = ctx.createBiquadFilter();
      echoHp.type = 'highpass';
      echoHp.frequency.value = 280;

      const fbL = ctx.createGain();
      fbL.gain.value = 0.16;
      const fbR = ctx.createGain();
      fbR.gain.value = 0.14;

      const hasStereoPanner = typeof ctx.createStereoPanner === 'function';
      if (hasStereoPanner) {
        const panL = ctx.createStereoPanner();
        panL.pan.value = -0.42;
        const panR = ctx.createStereoPanner();
        panR.pan.value = 0.42;
        this.voiceEchoIn.connect(echoHp);
        echoHp.connect(delayL);
        delayL.connect(echoLpL);
        echoLpL.connect(panL);
        panL.connect(this.voiceEchoOut);
        echoLpL.connect(fbL);
        fbL.connect(delayR);
        delayR.connect(echoLpR);
        echoLpR.connect(panR);
        panR.connect(this.voiceEchoOut);
        echoLpR.connect(fbR);
        fbR.connect(delayL);
      } else {
        this.voiceEchoIn.connect(echoHp);
        echoHp.connect(delayL);
        delayL.connect(echoLpL);
        echoLpL.connect(this.voiceEchoOut);
        echoLpL.connect(fbL);
        fbL.connect(delayR);
        delayR.connect(echoLpR);
        echoLpR.connect(this.voiceEchoOut);
        echoLpR.connect(fbR);
        fbR.connect(delayL);
      }

      // Very light tail from slapback into hall reverb
      const echoToRev = ctx.createGain();
      echoToRev.gain.value = 0.12;
      this.voiceEchoOut.connect(echoToRev);
      echoToRev.connect(this.voiceReverbNode);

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

      this.menuBusGain = ctx.createGain();
      this.menuBusGain.gain.value = 0.0;
      this.menuBusGain.connect(this.masterGain);

      this.initialized = true;
      this.preloadAll();
    } catch {
      // Ignore blocked audio contexts gracefully
    }
  }

  private preloadAll() {
    if (this.preloadStarted || !this.ctx) return;
    this.preloadStarted = true;
    // Decode ambMenu solo first so the heavy 120s stereo track starts crisply without
    // competing with 5 simultaneous decodeAudioData calls in batch 0.
    const rest = PRELOAD_ORDER.filter((k) => k !== 'ambMenu');
    const startRest = () => {
      if (this.disposed || !this.ctx) return;
      const batchSize = 5;
      const loadBatch = (start: number) => {
        if (this.disposed || !this.ctx || start >= rest.length) return;
        const slice = rest.slice(start, start + batchSize);
        Promise.all(slice.map((key) => this.loadBuffer(key))).finally(() => {
          if (!this.disposed && start + batchSize < rest.length) {
            const tid = window.setTimeout(() => loadBatch(start + batchSize), 80);
            this.preloadTimers.push(tid);
          }
        });
      };
      loadBatch(0);
    };

    void this.loadBuffer('ambMenu').then((buf) => {
      if (this.disposed) return;
      if (!buf) {
        this.menuFailed = true;
      } else if (this.menuDesired) {
        this.startMenuMusic();
      }
      const tid = window.setTimeout(startRest, 120);
      this.preloadTimers.push(tid);
    });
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
        if (key === 'ambDark' || key === 'ambIndustrial' || key === 'siren') {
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
    if (key === 'ambMenu') return;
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
    this.lastLoopTargets.set(key, 0.0);
  }

  private setTargetSmooth(
    key: string,
    param: AudioParam,
    target: number,
    now: number,
    timeConstant: number,
  ) {
    const safeTarget = Number.isFinite(target) ? Math.max(0, target) : 0;
    const prev = this.lastLoopTargets.get(key);
    if (prev !== undefined && Math.abs(prev - safeTarget) < 0.002) return;
    this.lastLoopTargets.set(key, safeTarget);
    param.setTargetAtTime(safeTarget, now, timeConstant);
  }

  private clearMenuTimer() {
    if (this.menuCrossfadeTimer !== null) {
      window.clearTimeout(this.menuCrossfadeTimer);
      this.menuCrossfadeTimer = null;
    }
  }

  private stopMenuSources(immediate = false) {
    this.clearMenuTimer();
    const ctx = this.ctx;
    const list = this.menuActiveSources;
    this.menuActiveSources = [];
    this.menuPlaying = false;
    if (!list.length) return;
    const now = ctx ? ctx.currentTime : 0;
    for (const entry of list) {
      try {
        if (!immediate && ctx) {
          entry.gain.gain.cancelScheduledValues(now);
          entry.gain.gain.setValueAtTime(entry.gain.gain.value, now);
          entry.gain.gain.linearRampToValueAtTime(0, now + 0.55);
          entry.src.stop(now + 0.6);
        } else {
          entry.src.stop();
        }
      } catch {
        // already stopped
      }
      if (immediate) {
        try {
          entry.src.disconnect();
          entry.gain.disconnect();
        } catch {
          // ignore
        }
      }
    }
  }

  private startMenuMusic() {
    if (this.disposed || !this.ctx || !this.menuBusGain || this.menuPlaying) return;
    if (this.ctx.state !== 'running') return;
    const buf = this.buffers.get('ambMenu');
    if (!buf) return;
    this.menuToken++;
    const token = this.menuToken;
    this.menuPlaying = true;
    this.playMenuSegment(buf, token, 0.05, 1.4);
  }

  private playMenuSegment(
    buf: AudioBuffer,
    token: number,
    offsetSec: number,
    fadeInSec: number,
  ) {
    const ctx = this.ctx;
    const bus = this.menuBusGain;
    if (this.disposed || !ctx || !bus || token !== this.menuToken || !this.menuDesired) return;

    const crossfadeSec = 4.2;
    const safeOffset = Math.min(Math.max(0, offsetSec), Math.max(0, buf.duration - 1));
    const usableDuration = Math.max(2, buf.duration - safeOffset);
    const fadeOutStart = Math.max(1, usableDuration - crossfadeSec);
    const now = ctx.currentTime;

    // Fade out any currently spinning segment smoothly so overlap never clips
    for (const prev of this.menuActiveSources) {
      try {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(prev.gain.gain.value, now);
        prev.gain.gain.linearRampToValueAtTime(0, now + crossfadeSec);
        prev.src.stop(now + crossfadeSec + 0.15);
      } catch {
        // ignore
      }
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(1.0, now + fadeInSec);
    src.connect(gain);
    gain.connect(bus);

    const entry = { src, gain };
    this.menuActiveSources.push(entry);

    src.onended = () => {
      const idx = this.menuActiveSources.indexOf(entry);
      if (idx !== -1) this.menuActiveSources.splice(idx, 1);
      try {
        src.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };

    src.start(now, safeOffset);

    this.clearMenuTimer();
    this.menuCrossfadeTimer = window.setTimeout(() => {
      this.menuCrossfadeTimer = null;
      if (this.disposed || token !== this.menuToken || !this.menuDesired) return;
      // Re-enter slightly past the quiet MP3 intro fade so the loop flows seamlessly
      const loopOffset = buf.duration > 20 ? 3.2 : 0.05;
      this.playMenuSegment(buf, token, loopOffset, crossfadeSec);
    }, fadeOutStart * 1000);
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

  private applySpatialPan(node: AudioNode, pan?: number): AudioNode {
    if (!this.ctx || pan === undefined || Math.abs(pan) < 0.01) return node;
    if (typeof this.ctx.createStereoPanner !== 'function') return node;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.92, Math.min(0.92, pan));
    node.connect(panner);
    return panner;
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
      pan?: number;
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

    tail = this.applySpatialPan(tail, opts?.pan);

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
    if (this.scareGain && this.ctx) {
      this.scareGain.gain.setTargetAtTime(
        Math.min(1.57, this.volume * 1.32),
        this.ctx.currentTime,
        0.04,
      );
    }
  }

  public setAmbienceVolume(v: number) {
    this.ambienceVolume = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 1));
  }

  public setSystemMuted(muted: boolean) {
    this.systemMuted = muted;
    if (!this.ctx) return;
    if (muted) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended' && !this.disposed) {
      this.ctx.resume().catch(() => {});
    }
  }

  public setRadarPingEnabled(enabled: boolean) {
    this.radarPingEnabled = enabled;
  }

  public setHeartbeatEnabled(enabled: boolean) {
    this.heartbeatEnabled = enabled;
  }

  public setAcousticSpace(space: 'locker' | 'tight' | 'room' | 'hall') {
    if (this.currentAcousticSpace === space) return;
    this.currentAcousticSpace = space;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const cfg =
      space === 'locker'
        ? { sfx: 0.09, voice: 0.06, echo: 0.02, lp: 920 }
        : space === 'tight'
        ? { sfx: 0.22, voice: 0.18, echo: 0.08, lp: 2600 }
        : space === 'room'
        ? { sfx: 0.36, voice: 0.29, echo: 0.16, lp: 3900 }
        : { sfx: 0.58, voice: 0.46, echo: 0.28, lp: 6200 };
    this.reverbGain?.gain.setTargetAtTime(cfg.sfx, now, 0.26);
    this.voiceReverbGain?.gain.setTargetAtTime(cfg.voice, now, 0.26);
    this.voiceEchoOut?.gain.setTargetAtTime(cfg.echo, now, 0.26);
    this.reverbFilter?.frequency.setTargetAtTime(cfg.lp, now, 0.24);
  }

  public setVoiceEnabled(enabled: boolean) {
    this.voiceEnabled = enabled;
    if (!enabled) {
      this.stopTapeVoice();
      this.stopCharacterVoice();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }
  }

  public stopCharacterVoice() {
    this.voiceToken++;
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.stop();
      } catch {
        // already stopped
      }
      this.activeVoiceSource.disconnect();
      this.activeVoiceSource = null;
    }
    if (this.activeVoiceGain) {
      this.activeVoiceGain.disconnect();
      this.activeVoiceGain = null;
    }
    this.activeVoiceKey = null;
  }

  public isVoicePlaying(): boolean {
    return this.activeVoiceSource !== null;
  }

  public getActiveVoiceKey(): AudioKey | null {
    return this.activeVoiceKey;
  }

  private routeVoice(node: AudioNode, dry = 1.0, reverbSend = 0.24, echoSend = 0.12) {
    if (!this.ctx || !this.masterGain) return;
    if (dry > 0) {
      const dg = this.ctx.createGain();
      dg.gain.value = dry;
      node.connect(dg);
      dg.connect(this.masterGain);
    }
    if (this.voiceReverbNode && reverbSend > 0) {
      const rg = this.ctx.createGain();
      rg.gain.value = reverbSend;
      node.connect(rg);
      rg.connect(this.voiceReverbNode);
    }
    if (this.voiceEchoIn && echoSend > 0) {
      const eg = this.ctx.createGain();
      eg.gain.value = echoSend;
      node.connect(eg);
      eg.connect(this.voiceEchoIn);
    }
  }

  public playCharacterVoiceKey(
    key: AudioKey,
    opts?: {
      volume?: number;
      wet?: number;
      echo?: number;
      dry?: number;
      lowpassHz?: number;
      pan?: number;
      onDuration?: (seconds: number) => void;
      onEnded?: () => void;
    },
  ) {
    this.stopCharacterVoice();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (!this.voiceEnabled || this.disposed) return;

    const token = ++this.voiceToken;
    const startBuffer = (buf: AudioBuffer | null) => {
      if (token !== this.voiceToken || this.disposed || !this.voiceEnabled) return;
      if (!buf || !this.ctx || !this.masterGain) {
        opts?.onEnded?.();
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;

      let tail: AudioNode = src;
      if (opts?.lowpassHz && opts.lowpassHz < 16000) {
        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = opts.lowpassHz;
        tail.connect(lp);
        tail = lp;
      }

      tail = this.applySpatialPan(tail, opts?.pan);

      const gain = this.ctx.createGain();
      gain.gain.value = opts?.volume ?? 0.96;
      tail.connect(gain);

      this.routeVoice(gain, opts?.dry ?? 1.0, opts?.wet ?? 0.24, opts?.echo ?? 0.12);

      // Duck active cassette gently so both remain intelligible if overlapping
      if (this.activeTapeSource) {
        this.setTapeDucked(true);
      }

      src.onended = () => {
        if (this.activeVoiceSource === src) {
          this.activeVoiceSource = null;
          this.activeVoiceGain = null;
          this.activeVoiceKey = null;
          if (this.activeTapeSource) {
            this.setTapeDucked(false);
          }
          opts?.onEnded?.();
        }
      };

      this.activeVoiceSource = src;
      this.activeVoiceGain = gain;
      this.activeVoiceKey = key;
      src.start(0);
      opts?.onDuration?.(buf.duration + 0.9);
    };

    const cached = this.buffers.get(key);
    if (cached) {
      startBuffer(cached);
    } else {
      void this.loadBuffer(key).then(startBuffer);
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
    if (this.activeTapeNoise) {
      try {
        this.activeTapeNoise.stop();
      } catch {
        // already stopped
      }
      this.activeTapeNoise.disconnect();
      this.activeTapeNoise = null;
    }
    if (this.activeTapeGain) {
      this.activeTapeGain.disconnect();
      this.activeTapeGain = null;
    }
    this.activeTapeKey = null;
  }

  private playRadioSquelch(bus: AudioNode, ctx: AudioContext, delay = 0, duration = 0.085, level = 0.09) {
    if (!this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2150, now);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(level, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(bp);
    bp.connect(g);
    g.connect(bus);
    src.start(now, Math.random() * 0.6, duration + 0.02);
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
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = buf;

      // Walkie-talkie / radio bus so voice, static hiss & squelch duck together on pause
      const radioBus = ctx.createGain();
      radioBus.gain.value = 1.0;

      // Narrowband radio EQ: cut muddy lows & crisp highs, boost nasal midrange speaker cone
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 480;
      hp.Q.value = 0.85;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2850;
      lp.Q.value = 1.05;

      const midPeak = ctx.createBiquadFilter();
      midPeak.type = 'peaking';
      midPeak.frequency.value = 1550;
      midPeak.Q.value = 1.3;
      midPeak.gain.value = 2.4;

      // Subtle radio overdrive grit while keeping Russian speech intelligible and gentle
      const shaper = ctx.createWaveShaper();
      shaper.curve = this.createDistortionCurve(8);
      shaper.oversample = '2x';

      // Broadcast compressor tuned gently so cassettes never blast ear drums
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 12;
      comp.ratio.value = 4;
      comp.attack.value = 0.008;
      comp.release.value = 0.16;

      // Balanced tape level (~3.8x quieter than previous screaming 1.45 gain)
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 0.36;

      src.connect(hp);
      hp.connect(lp);
      lp.connect(midPeak);
      midPeak.connect(shaper);
      shaper.connect(comp);
      comp.connect(voiceGain);
      voiceGain.connect(radioBus);

      // Subtle continuous radio static hiss while transmission is active
      let noiseSrc: AudioBufferSourceNode | null = null;
      if (this.noiseBuffer) {
        noiseSrc = ctx.createBufferSource();
        noiseSrc.buffer = this.noiseBuffer;
        noiseSrc.loop = true;
        const staticBp = ctx.createBiquadFilter();
        staticBp.type = 'bandpass';
        staticBp.frequency.value = 1950;
        staticBp.Q.value = 1.15;
        const staticGain = ctx.createGain();
        staticGain.gain.value = 0.012;
        noiseSrc.connect(staticBp);
        staticBp.connect(staticGain);
        staticGain.connect(radioBus);
        noiseSrc.start(0);
      }

      // Soft opening radio squelch burst
      this.playRadioSquelch(radioBus, ctx, 0, 0.08, 0.042);

      this.route(radioBus, 0.06);

      src.onended = () => {
        if (this.disposed) return;
        if (this.activeTapeSource === src) {
          this.playRadioSquelch(radioBus, ctx, 0, 0.09, 0.032);
          if (noiseSrc) {
            try {
              noiseSrc.stop(ctx.currentTime + 0.12);
            } catch {
              // already stopped
            }
          }
          window.setTimeout(() => {
            if (!this.disposed && this.activeTapeGain === radioBus) {
              radioBus.disconnect();
              this.activeTapeGain = null;
            }
          }, 160);
          this.activeTapeSource = null;
          this.activeTapeNoise = null;
          this.activeTapeKey = null;
        }
      };

      this.activeTapeSource = src;
      this.activeTapeNoise = noiseSrc;
      this.activeTapeGain = radioBus;
      this.activeTapeKey = key;
      src.start(0);
      if (onDuration) onDuration(buf.duration + 0.9);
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

    const hasMenuSample = this.buffers.has('ambMenu');
    const hasDarkSample = this.loops.has('ambDark');
    const hasIndSample = this.loops.has('ambIndustrial');
    const hasSirenSample = this.loops.has('siren');

    // Real ElevenLabs looping beds — balanced lower and gently ducked during speech!
    const speechDuck = this.activeVoiceSource || this.activeTapeSource ? 0.52 : 1.0;
    const ambScale = this.ambienceVolume;

    // Dedicated menu music lifecycle: start cleanly when entering menu, crossfade seamlessly,
    // and fade/stop cleanly on exit so it never drifts or clashes with gameplay ambience.
    if (inMenu !== this.menuDesired) {
      this.menuDesired = inMenu;
      if (inMenu) {
        if (hasMenuSample) this.startMenuMusic();
      } else {
        this.menuToken++;
        this.stopMenuSources(false);
      }
    } else if (inMenu && hasMenuSample && !this.menuPlaying && this.ctx.state === 'running') {
      this.startMenuMusic();
    }

    if (this.menuBusGain) {
      this.setTargetSmooth('menuBus', this.menuBusGain.gain, (inMenu ? 0.36 : 0.0) * ambScale, now, 0.45);
    }

    const darkLoop = this.loops.get('ambDark');
    if (darkLoop) {
      const darkTarget = playing
        ? (powerRestored ? 0.18 + danger * 0.15 : 0.34 + danger * 0.18) * speechDuck * ambScale
        : inMenu
        ? 0.04 * ambScale
        : 0.2 * speechDuck * ambScale;
      this.setTargetSmooth('ambDark', darkLoop.gain.gain, darkTarget, now, 0.35);
    }

    const indLoop = this.loops.get('ambIndustrial');
    if (indLoop) {
      const indTarget = playing
        ? (powerRestored ? 0.32 + danger * 0.14 : 0.07 + danger * 0.12) * speechDuck * ambScale
        : inMenu
        ? 0.0
        : (powerRestored ? 0.14 : 0.05) * speechDuck * ambScale;
      this.setTargetSmooth('ambIndustrial', indLoop.gain.gain, indTarget, now, 0.4);
    }

    const sirenLoop = this.loops.get('siren');
    if (sirenLoop) {
      const sirenTarget = (powerRestored && playing ? 0.2 : powerRestored ? 0.08 : 0.0) * speechDuck * ambScale;
      this.setTargetSmooth('siren', sirenLoop.gain.gain, sirenTarget, now, 0.3);
    }

    // Smoothly fade procedural fallbacks down once real samples are streaming
    // (and keep them silent in the menu while ambMenu is loading so keys don't clash)
    const droneTarget = hasDarkSample || (inMenu && !this.menuFailed)
      ? 0.0
      : (playing
        ? 0.14 + danger * 0.16
        : inMenu
        ? 0.06
        : 0.07) * ambScale;
    this.setTargetSmooth('drone', this.droneGain.gain, droneTarget, now, 0.4);

    if (this.rumbleGain) {
      const rumbleTarget =
        hasDarkSample || hasIndSample || (inMenu && !this.menuFailed)
          ? 0.0
          : (playing
            ? 0.12 + danger * 0.08
            : inMenu
            ? 0.05
            : 0.06) * ambScale;
      this.setTargetSmooth('rumble', this.rumbleGain.gain, rumbleTarget, now, 0.4);
    }

    if (this.menuPadGain) {
      this.setTargetSmooth(
        'menuPad',
        this.menuPadGain.gain,
        inMenu && this.menuFailed ? 0.18 * ambScale : 0.0,
        now,
        0.55,
      );
    }
    if (this.menuWindGain) {
      this.setTargetSmooth(
        'menuWind',
        this.menuWindGain.gain,
        inMenu && this.menuFailed ? 0.12 * ambScale : 0.0,
        now,
        0.55,
      );
    }

    if (powerRestored && playing && !hasSirenSample) {
      const wail = Math.sin(time * 2.4) * 0.5 + 0.5;
      this.sirenOsc.frequency.setTargetAtTime(320 + wail * 320, now, 0.05);
      const pulse = (Math.sin(time * 1.35) > -0.2 ? 0.085 : 0.015) * ambScale;
      this.sirenGain.gain.setTargetAtTime(pulse, now, 0.08);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.2);
    }

    // Dynamic distance-based heavy heartbeat
    if (this.heartbeatEnabled && playing && danger > 0.2) {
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
    if (!this.radarPingEnabled || !this.ctx || !this.masterGain) return;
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

  public playFootstep(
    isDenis: boolean,
    proximity = 1,
    heavy = false,
    spatial?: { pan?: number; occluded?: boolean },
  ) {
    if (!this.ctx || !this.masterGain) return;
    const occ = Boolean(spatial?.occluded);
    const pan = spatial?.pan;

    if (isDenis) {
      const occGain = occ ? 0.72 : 1.0;
      const vol = Math.max(0.02, Math.min(0.88, proximity * (heavy ? 0.86 : 0.62) * occGain));
      const lpHz = occ
        ? proximity < 0.45
          ? 640
          : 940
        : proximity < 0.4
        ? 1650
        : 4400;
      const key: AudioKey = heavy ? 'stepMonster' : 'stepDenis';
      if (
        this.playSample(key, {
          volume: vol,
          rate: (heavy ? 0.9 : 0.95) + Math.random() * 0.12,
          wet: occ ? 0.56 : 0.42,
          lowpassHz: lpHz,
          pan,
        })
      ) {
        return;
      }
    } else {
      this.stopPlayerFootsteps();
      const key: AudioKey = heavy ? 'stepHeavy' : 'stepPlayer';
      const buf = this.buffers.get(key);
      if (buf) {
        const now = this.ctx.currentTime;
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = (heavy ? 1.0 : 0.94) + Math.random() * 0.12;
        const stepGain = this.ctx.createGain();
        const stepScale = Math.max(0.32, Math.min(1.15, proximity));
        stepGain.gain.setValueAtTime((heavy ? 0.46 : 0.34) * stepScale, now);
        src.connect(stepGain);
        this.route(stepGain, 0.16);
        this.activePlayerStepSource = src;
        this.activePlayerStepGain = stepGain;
        src.onended = () => {
          if (this.activePlayerStepSource === src) {
            this.activePlayerStepSource = null;
            this.activePlayerStepGain = null;
          }
        };
        src.start(now);
        return;
      }
      void this.loadBuffer(key);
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
    lp.frequency.value = isDenis
      ? (heavy ? 185 : 220) * (occ ? 0.65 : 1.0)
      : 340;

    const vol = isDenis
      ? Math.max(0, Math.min(0.48, proximity * (heavy ? 0.48 : 0.36) * (occ ? 0.72 : 1.0)))
      : (heavy ? 0.17 : 0.1) * Math.max(0.32, Math.min(1.15, proximity));
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isDenis ? 0.19 : 0.095));
    osc.connect(lp);
    const panned = isDenis ? this.applySpatialPan(lp, pan) : lp;
    panned.connect(g);
    this.route(g, isDenis ? (occ ? 0.62 : 0.5) : 0.16);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public stopPlayerFootsteps() {
    const src = this.activePlayerStepSource;
    const g = this.activePlayerStepGain;
    this.activePlayerStepSource = null;
    this.activePlayerStepGain = null;
    if (!src || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      if (g) {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
      }
      src.stop(now + 0.045);
    } catch {
      // Source may have already ended
    }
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
    const nowMs = performance.now();
    // Gate rapid spam clicks so overlapping switch audio can never crackle or hang
    if (nowMs - this.lastFlashlightClickMs < 95) return;
    this.lastFlashlightClickMs = nowMs;

    // Cleanly stop any previous click voice still decaying
    if (this.activeClickSource) {
      try {
        this.activeClickSource.stop();
        this.activeClickSource.disconnect();
      } catch {
        // already stopped
      }
      this.activeClickSource = null;
    }
    if (this.activeClickOscs.length > 0) {
      for (const o of this.activeClickOscs) {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // already stopped
        }
      }
      this.activeClickOscs.length = 0;
    }

    const src = this.playSample('flashlightClick', {
      volume: 0.52,
      rate: 0.96 + Math.random() * 0.08,
      wet: 0.04,
    });
    if (src) {
      this.activeClickSource = src;
      src.onended = () => {
        if (this.activeClickSource === src) this.activeClickSource = null;
      };
      return;
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.024].forEach((d, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(idx === 0 ? 1680 : 940, now + d);
      osc.frequency.exponentialRampToValueAtTime(280, now + d + 0.026);
      g.gain.setValueAtTime(idx === 0 ? 0.11 : 0.065, now + d);
      g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.03);
      osc.connect(g);
      this.route(g, 0.04);
      osc.start(now + d);
      osc.stop(now + d + 0.035);
      this.activeClickOscs.push(osc);
      osc.onended = () => {
        const i = this.activeClickOscs.indexOf(osc);
        if (i >= 0) this.activeClickOscs.splice(i, 1);
      };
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

  public playSparkBurst(
    proximity: number,
    spatial?: { pan?: number; occluded?: boolean },
  ) {
    if (!this.ctx || proximity < 0.08) return;
    const occ = Boolean(spatial?.occluded);
    const pan = spatial?.pan;
    const effVol = Math.min(0.68, 0.58 * proximity) * (occ ? 0.62 : 1.0);
    if (
      this.playSample('spark', {
        volume: effVol,
        rate: 0.9 + Math.random() * 0.24,
        wet: occ ? 0.42 : 0.30,
        lowpassHz: occ ? 1200 : undefined,
        pan,
      })
    ) {
      return;
    }
    if (!this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = occ ? 'bandpass' : 'highpass';
    filter.frequency.value = occ ? 950 : 2100;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16 * proximity * (occ ? 0.65 : 1.0), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filter);
    const panned = this.applySpatialPan(filter, pan);
    panned.connect(g);
    this.route(g, occ ? 0.5 : 0.42);
    src.start(now, Math.random() * Math.max(0, this.noiseBuffer.duration - 0.14), 0.13);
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

  public playBlastDoorOpen() {
    this.playSample('trenchGroan', { volume: 0.72, rate: 0.78, wet: 0.6 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Heavy hydraulic slide groan
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.linearRampToValueAtTime(48, now + 2.2);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.5);
    osc.connect(lp);
    lp.connect(g);
    this.route(g, 0.65);
    osc.start(now);
    osc.stop(now + 2.6);
    // Pneumatic seal hiss
    if (this.noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.setValueAtTime(1400, now);
      hp.Q.value = 1.4;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.16, now + 0.08);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      n.connect(hp);
      hp.connect(ng);
      this.route(ng, 0.35);
      n.start(now);
      n.stop(now + 1.15);
    }
  }

  public playTrapArmed() {
    this.playSample('powerWindup', { volume: 0.72, rate: 1.12, wet: 0.45 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 1.4);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
    osc.connect(g);
    this.route(g, 0.55);
    osc.start(now);
    osc.stop(now + 1.85);
  }

  public playElectroExecution() {
    this.playSample('spark', { volume: 0.9, rate: 0.75, wet: 0.55 });
    this.playSample('breakerSlam', { volume: 0.95, rate: 0.72, wet: 0.6, delay: 2.35 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Continuous brutal 50Hz/100Hz arc buzz during electrocution (0..2.5s)
    [55, 110, 165].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = i === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.18, now + 2.3);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'lowpass';
      bp.frequency.setValueAtTime(i === 0 ? 480 : 1200, now);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.22 : 0.08, now + 0.15);
      g.gain.setValueAtTime(i === 0 ? 0.24 : 0.1, now + 2.25);
      g.gain.exponentialRampToValueAtTime(0.001, now + 2.7);
      osc.connect(bp);
      bp.connect(g);
      this.route(g, 0.55);
      osc.start(now);
      osc.stop(now + 2.75);
    });
    // Massive hydraulic press slam impact at t=2.45s
    const slamT = now + 2.45;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, slamT);
    sub.frequency.exponentialRampToValueAtTime(24, slamT + 0.75);
    sg.gain.setValueAtTime(0.55, slamT);
    sg.gain.exponentialRampToValueAtTime(0.001, slamT + 0.85);
    sub.connect(sg);
    this.route(sg, 0.75);
    sub.start(slamT);
    sub.stop(slamT + 0.9);
    if (this.noiseBuffer) {
      const crunch = this.ctx.createBufferSource();
      crunch.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1850, slamT);
      lp.frequency.exponentialRampToValueAtTime(220, slamT + 0.95);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.38, slamT);
      cg.gain.exponentialRampToValueAtTime(0.001, slamT + 1.0);
      crunch.connect(lp);
      lp.connect(cg);
      this.route(cg, 0.7);
      crunch.start(slamT);
      crunch.stop(slamT + 1.05);
    }
  }

  public playValveTurn(correct: boolean) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = correct ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(correct ? 440 : 195, now);
    osc.frequency.exponentialRampToValueAtTime(correct ? 660 : 120, now + 0.14);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    this.route(g, 0.25);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playDoorSlam(spatial?: { pan?: number; occluded?: boolean }) {
    const occ = Boolean(spatial?.occluded);
    const pan = spatial?.pan;
    this.playSample('breakerSlam', {
      volume: 0.92 * (occ ? 0.78 : 1.0),
      rate: 0.85,
      wet: occ ? 0.62 : 0.52,
      lowpassHz: occ ? 860 : undefined,
      pan,
    });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    g.gain.setValueAtTime(0.45 * (occ ? 0.82 : 1.0), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(g);
    const panned = this.applySpatialPan(g, pan);
    this.route(panned, occ ? 0.7 : 0.6);
    sub.start(now);
    sub.stop(now + 0.6);
  }

  public playGearMechanism() {
    this.playSample('trenchGroan', { volume: 0.8, rate: 0.9, wet: 0.5 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [0, 0.35, 0.7, 1.05].forEach((d, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(120 + idx * 35, now + d);
      osc.frequency.exponentialRampToValueAtTime(70 + idx * 25, now + d + 0.18);
      g.gain.setValueAtTime(0.11, now + d);
      g.gain.exponentialRampToValueAtTime(0.001, now + d + 0.22);
      osc.connect(g);
      this.route(g, 0.45);
      osc.start(now + d);
      osc.stop(now + d + 0.24);
    });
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

  public playKeypadBeep(digit?: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const base = typeof digit === 'number' && Number.isFinite(digit) ? 620 + digit * 48 : 540;
    osc.type = 'square';
    osc.frequency.setValueAtTime(base, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(g);
    this.route(g, 0.14);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playKeypadResult(ok: boolean) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const seq = ok ? [523, 659, 784, 1046] : [220, 175];
    seq.forEach((freq, i) => {
      if (!this.ctx) return;
      const t0 = now + i * (ok ? 0.085 : 0.14);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = ok ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(ok ? 0.16 : 0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + (ok ? 0.22 : 0.18));
      osc.connect(g);
      this.route(g, 0.24);
      osc.start(t0);
      osc.stop(t0 + (ok ? 0.24 : 0.2));
    });
    if (ok) {
      this.playBlastDoorOpen();
    }
  }

  public playMagUnlock() {
    this.playSample('lockerOpen', { volume: 0.72, rate: 0.85, wet: 0.35 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(310, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.18);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    this.route(g, 0.22);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playGeneratorStart() {
    this.playSample('powerWindup', { volume: 0.78, rate: 0.86, wet: 0.42 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Sputtering ignition coughs
    for (const [offset, freq] of [
      [0.05, 58],
      [0.24, 66],
      [0.45, 74],
    ] as const) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + offset + 0.14);
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.14, now + offset + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.17);
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340;
      osc.connect(lp);
      lp.connect(g);
      this.route(g, 0.25);
      osc.start(now + offset);
      osc.stop(now + offset + 0.19);
    }
    // Steady warm low-end hum spool-up
    const hum = this.ctx.createOscillator();
    const hg = this.ctx.createGain();
    hum.type = 'triangle';
    hum.frequency.setValueAtTime(48, now + 0.52);
    hum.frequency.exponentialRampToValueAtTime(84, now + 1.35);
    hg.gain.setValueAtTime(0.001, now + 0.52);
    hg.gain.linearRampToValueAtTime(0.13, now + 0.85);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    hum.connect(hg);
    this.route(hg, 0.28);
    hum.start(now + 0.52);
    hum.stop(now + 1.95);
  }

  public playElevatorStart() {
    this.playSample('breakerSlam', { volume: 0.72, rate: 0.78, wet: 0.45 });
    this.playSample('powerWindup', { volume: 0.82, rate: 0.74, wet: 0.55, delay: 0.12 });
    this.playSample('trenchGroan', { volume: 0.65, rate: 0.72, wet: 0.6, delay: 0.42 });
  }

  public playEquipmentPickup(kind: 'flashlight' | 'radar') {
    if (kind === 'flashlight') {
      this.playSample('pickupBattery', { volume: 0.8, rate: 0.94, wet: 0.18 });
      this.playSample('flashlightClick', { volume: 0.92, rate: 1.0, wet: 0.16, delay: 0.24 });
      return;
    }
    this.playSample('tapeClick', { volume: 0.86, rate: 0.92, wet: 0.22 });
    this.playSample('radarSoft', { volume: 0.78, rate: 1.02, wet: 0.3, delay: 0.28 });
    this.playSample('radarSoft', { volume: 0.52, rate: 1.18, wet: 0.32, delay: 0.56 });
  }

  public playDistantShaftTension(variant: 0 | 1 | 2) {
    if (variant === 0) {
      this.playSample('distantClang', { volume: 0.46, rate: 0.74, wet: 0.68 });
    } else if (variant === 1) {
      this.playSample('structuralGroan', { volume: 0.44, rate: 0.82, wet: 0.7 });
    } else {
      this.playSample('trenchGroan', { volume: 0.36, rate: 0.68, wet: 0.72 });
      this.playSample('boltClang', { volume: 0.3, rate: 0.78, wet: 0.64, delay: 0.45 });
    }
  }

  public playCableSnap() {
    this.playSample('trenchCollapse', { volume: 1.0, rate: 0.88, wet: 0.62 });
    this.playSample('spark', { volume: 0.86, rate: 0.9, wet: 0.45, delay: 0.08 });
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const whip = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    whip.type = 'sawtooth';
    whip.frequency.setValueAtTime(1480, now);
    whip.frequency.exponentialRampToValueAtTime(72, now + 0.42);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    whip.connect(g);
    this.route(g, 0.52);
    whip.start(now);
    whip.stop(now + 0.52);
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
    this.stopCharacterVoice();
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this.scareBus ?? this.masterGain;

    // 1. Primary ElevenLabs slam + scream straight through scareBus (~15% softer than peak)
    const playedSlam = this.playSample('jumpscareSlam', {
      volume: isMonster ? 1.57 : 1.45,
      rate: isMonster ? 0.88 : 1.0,
      bus: out,
    });
    const playedScream = this.playSample('jumpscareScream', {
      volume: isMonster ? 1.55 : 1.46,
      rate: isMonster ? 0.82 : 1.03,
      delay: 0.008,
      bus: out,
    });
    // Subtle echoing hall tail so it still feels trapped inside the cavernous Soviet plant
    this.playSample('jumpscareScream', {
      volume: isMonster ? 0.61 : 0.53,
      rate: isMonster ? 0.82 : 1.03,
      wet: 0.65,
      delay: 0.025,
    });

    // 2. Unnatural pitch-shifted horror scream chorus layer
    this.playSample('jumpscareScream', {
      volume: isMonster ? 1.06 : 0.92,
      rate: isMonster ? 0.65 : 1.27,
      delay: 0.042,
      bus: out,
    });

    // 3. Roaring/growling surge filling the gap right into the camera slap
    this.playSample('transformRoar', {
      volume: isMonster ? 1.19 : 0.89,
      rate: isMonster ? 0.84 : 1.08,
      delay: 0.14,
      bus: out,
    });
    this.playSample('monsterGrowl', {
      volume: isMonster ? 1.12 : 0.89,
      rate: isMonster ? 0.78 : 0.96,
      delay: 0.34,
      bus: out,
    });

    // 4. White-noise air-rip shock transient on exact frame 0
    if (this.noiseBuffer) {
      const burst = ctx.createBufferSource();
      burst.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(isMonster ? 920 : 1450, now);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.19);
      bp.Q.value = 1.1;
      const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.94, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      burst.connect(bp);
      bp.connect(bg);
      bg.connect(out);
      burst.start(now, 0, 0.25);
    }

    // 5. Brutal distorted metal/brass horror shriek cluster (slices right through speakers & headphones!)
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.createDistortionCurve(isMonster ? 68 : 54);
    shaper.oversample = '2x';
    const stingBus = ctx.createGain();
    const stingVol = playedSlam || playedScream ? 0.78 : 1.25;
    stingBus.gain.setValueAtTime(stingVol, now);
    stingBus.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
    stingBus.connect(shaper);
    shaper.connect(out);

    // Double sub-bass chest punch (brutal frame-0 slam + rattling secondary drop)
    [0, 0.24].forEach((offset, idx) => {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      const t0 = now + offset;
      sub.frequency.setValueAtTime(
        isMonster ? (idx === 0 ? 156 : 112) : idx === 0 ? 178 : 128,
        t0,
      );
      sub.frequency.exponentialRampToValueAtTime(20, t0 + (idx === 0 ? 0.56 : 0.62));
      subGain.gain.setValueAtTime(idx === 0 ? 1.4 : 0.98, t0);
      subGain.gain.exponentialRampToValueAtTime(0.001, t0 + (idx === 0 ? 0.66 : 0.72));
      sub.connect(subGain);
      subGain.connect(out);
      sub.start(t0);
      sub.stop(t0 + 0.76);
    });

    // Dissonant tearing shriek frequencies (tuned for maximum human startle response!)
    const shriekFreqs = playedSlam || playedScream
      ? isMonster
        ? [103.8, 277.2, 622.3, 987.8, 1480.0, 2093.0]
        : [155.6, 349.2, 659.3, 932.3, 1396.9, 1975.5]
      : isMonster
      ? [69.3, 103.8, 196.0, 277.2, 415.3, 622.3, 987.8, 1568.0]
      : [82.4, 155.6, 233.1, 349.2, 659.3, 932.3, 1396.9, 1975.5];
    shriekFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * (idx % 2 === 0 ? 0.58 : 0.78), now + 1.45);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(playedSlam || playedScream ? 0.1 : 0.15, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.48);
      osc.connect(g);
      g.connect(stingBus);
      osc.start(now);
      osc.stop(now + 1.54);
    });
  }

  public playJumpscareSlap(isMonster = false) {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this.scareBus ?? this.masterGain;

    // 1. Heavy meaty hand-smack across the camera (~15% softer)
    this.playSample('trenchImpact', {
      volume: isMonster ? 1.57 : 1.45,
      rate: isMonster ? 0.88 : 1.08,
      bus: out,
    });
    // Metallic crunch / cracked camera housing snap
    this.playSample('trenchCollapse', {
      volume: 0.89,
      rate: 1.62,
      highpassHz: 1450,
      delay: 0.008,
      bus: out,
    });
    this.playSample('boltClang', {
      volume: 0.61,
      rate: 1.38,
      highpassHz: 1200,
      delay: 0.018,
      wet: 0.4,
    });

    // 2. Razor-sharp palm-slap transient crack (white noise smack)
    if (this.noiseBuffer) {
      const slap = ctx.createBufferSource();
      slap.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1100;
      const peak = ctx.createBiquadFilter();
      peak.type = 'peaking';
      peak.frequency.value = 2650;
      peak.gain.value = 11;
      peak.Q.value = 1.4;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(1.4, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      slap.connect(hp);
      hp.connect(peak);
      peak.connect(sg);
      sg.connect(out);
      slap.start(now, Math.random() * 0.4, 0.16);

      // 3. Cracked glass lens micro-shards snapping right after impact
      for (let i = 0; i < 5; i++) {
        const dt = 0.018 + i * 0.03 + Math.random() * 0.02;
        const shard = ctx.createBufferSource();
        shard.buffer = this.noiseBuffer;
        const sbp = ctx.createBiquadFilter();
        sbp.type = 'bandpass';
        sbp.frequency.value = 3400 + Math.random() * 3200;
        sbp.Q.value = 5.5;
        const cg = ctx.createGain();
        cg.gain.setValueAtTime(0.45 - i * 0.06, now + dt);
        cg.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.055);
        shard.connect(sbp);
        sbp.connect(cg);
        cg.connect(out);
        shard.start(now + dt, Math.random() * 0.6, 0.07);
      }
    }

    // 4. Massive skull-rattling sub boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(isMonster ? 195 : 210, now);
    sub.frequency.exponentialRampToValueAtTime(19, now + 0.42);
    subGain.gain.setValueAtTime(1.55, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(now);
    sub.stop(now + 0.52);

    // 5. Subtle stunned ear-ringing tinnitus fade (makes the hit feel visceral & real!)
    const ring = ctx.createOscillator();
    const ringGain = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(3420, now + 0.04);
    ringGain.gain.setValueAtTime(0.001, now + 0.04);
    ringGain.gain.linearRampToValueAtTime(0.058, now + 0.14);
    ringGain.gain.exponentialRampToValueAtTime(0.0008, now + 1.45);
    ring.connect(ringGain);
    ringGain.connect(this.masterGain);
    ring.start(now + 0.04);
    ring.stop(now + 1.5);
  }

  public playJumpscareFloorThud() {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const out = this.scareBus ?? this.masterGain;

    this.playSample('trenchImpact', {
      volume: 1.05,
      rate: 0.72,
      lowpassHz: 480,
      wet: 0.35,
    });
    const sub = ctx.createOscillator();
    const g = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(102, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.34);
    g.gain.setValueAtTime(0.95, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    sub.connect(g);
    g.connect(out);
    sub.start(now);
    sub.stop(now + 0.42);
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

  public speak(
    text: string,
    speaker: 'Денчик' | 'Монстр Денис' | 'Саня' | 'Кассета',
    onDuration?: (seconds: number) => void,
    onEnded?: () => void,
    distanceFactor = 0.25,
    spatial?: { pan?: number; occluded?: boolean },
  ) {
    if (!this.voiceEnabled) return;

    // Real ElevenLabs voiceover lookup for Sanya, Denchik & Monster Denis
    if (speaker !== 'Кассета') {
      const key = VOICE_TEXT_TO_KEY[speaker]?.[text];
      if (key) {
        const d = Math.max(0, Math.min(1, distanceFactor));
        const occ = Boolean(spatial?.occluded);
        const pan = spatial?.pan;
        if (speaker === 'Монстр Денис') {
          this.playCharacterVoiceKey(key, {
            volume: (0.96 - d * 0.12) * (occ ? 0.78 : 1.0),
            dry: (1.0 - d * 0.18) * (occ ? 0.76 : 1.0),
            wet: 0.34 + d * 0.18 + (occ ? 0.12 : 0),
            echo: 0.2 + d * 0.12,
            lowpassHz: occ ? Math.min(1450, 16000 - d * 8500) : 16000 - d * 8500,
            pan,
            onDuration,
            onEnded,
          });
        } else if (speaker === 'Денчик') {
          this.playCharacterVoiceKey(key, {
            volume: (0.95 - d * 0.14) * (occ ? 0.78 : 1.0),
            dry: (1.0 - d * 0.2) * (occ ? 0.76 : 1.0),
            wet: 0.24 + d * 0.18 + (occ ? 0.12 : 0),
            echo: 0.12 + d * 0.12,
            lowpassHz: occ ? Math.min(1300, 16000 - d * 9000) : 16000 - d * 9000,
            pan,
            onDuration,
            onEnded,
          });
        } else {
          // Саня (shout inside factory hall, crisp & clear)
          this.playCharacterVoiceKey(key, {
            volume: 0.92,
            dry: 1.0,
            wet: 0.16,
            echo: 0.08,
            onDuration,
            onEnded,
          });
        }
        return;
      }
    }

    // Do not fall back to robotic browser TTS for unvoiced lines
    return;
  }

  public playDistantBang(intensity = 0.7) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(0.28 * intensity, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(31, now + 0.85);
    osc.connect(g);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(160, now + 0.9);
    bp.Q.value = 1.6;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.26 * intensity, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(this.reverbNode || this.masterGain);
    g.connect(this.masterGain);
    if (this.reverbNode) g.connect(this.reverbNode);

    osc.start(now);
    osc.stop(now + 1.2);
    noise.start(now);
    noise.stop(now + 0.95);
  }

  public playCraneCreak() {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.linearRampToValueAtTime(128, now + 1.4);
    osc.frequency.linearRampToValueAtTime(152, now + 2.2);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 390;
    bp.Q.value = 6.5;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.3);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.reverbNode || this.masterGain);
    osc.start(now);
    osc.stop(now + 2.35);
  }

  public playShaftThump() {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    for (const delay of [0, 0.34]) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(64, t);
      osc.frequency.exponentialRampToValueAtTime(24, t + 0.48);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(delay === 0 ? 0.36 : 0.25, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(g);
      g.connect(this.masterGain);
      if (this.reverbNode) g.connect(this.reverbNode);
      osc.start(t);
      osc.stop(t + 0.68);
    }
  }

  public playPaAnnouncement() {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer) return;
    const reverbDest: AudioNode = this.reverbNode || master;
    const now = ctx.currentTime;
    // Classic Soviet PA two-tone horn chime + brief static hiss
    const notes = [523.25, 392.0];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.26;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(bp);
      bp.connect(g);
      g.connect(reverbDest);
      osc.start(t);
      osc.stop(t + 0.42);
    });
    const hiss = ctx.createBufferSource();
    hiss.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1850;
    hp.Q.value = 1.4;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(0.001, now);
    hg.gain.linearRampToValueAtTime(0.055, now + 0.08);
    hg.gain.exponentialRampToValueAtTime(0.001, now + 1.4);
    hiss.connect(hp);
    hp.connect(hg);
    hg.connect(master);
    hiss.start(now);
    hiss.stop(now + 1.45);
  }

  public playPuddleSplash(heavy: boolean) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    this.stopPlayerFootsteps();
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 1450 : 1080, now);
    bp.frequency.exponentialRampToValueAtTime(420, now + (heavy ? 0.24 : 0.16));
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(heavy ? 0.22 : 0.11, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.17));
    src.connect(bp);
    bp.connect(g);
    this.route(g, 0.22);
    this.activePlayerStepSource = src;
    this.activePlayerStepGain = g;
    src.onended = () => {
      if (this.activePlayerStepSource === src) {
        this.activePlayerStepSource = null;
        this.activePlayerStepGain = null;
      }
    };
    src.start(now);
    src.stop(now + 0.3);
  }

  public playSteamRelease() {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2200, now);
    hp.frequency.exponentialRampToValueAtTime(1150, now + 2.4);
    hp.Q.value = 0.7;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.28, now + 0.08);
    g.gain.setValueAtTime(0.22, now + 1.4);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.75);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.masterGain);
    if (this.reverbNode) g.connect(this.reverbNode);
    src.start(now);
    src.stop(now + 2.8);
  }

  public playLockerKnock(prox = 0.85, spatial?: { pan?: number; occluded?: boolean }) {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain) return;
    const occ = Boolean(spatial?.occluded);
    const now = ctx.currentTime;
    for (const delay of [0, 0.24, 0.49]) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.09);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = occ ? 310 : 520;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(
        0.32 * Math.max(0.22, prox) * (occ ? 0.78 : 1.0),
        t + 0.008,
      );
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(lp);
      const panned = this.applySpatialPan(lp, spatial?.pan);
      panned.connect(g);
      g.connect(this.masterGain);
      if (this.reverbNode) g.connect(this.reverbNode);
      osc.start(t);
      osc.stop(t + 0.16);
    }
  }

  /** Metallic overhead scrape + hollow duct thump when Denis crawls through ceiling vents. */
  public playVentCrawl(prox = 0.7, spatial?: { pan?: number; occluded?: boolean }) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const occ = Boolean(spatial?.occluded);
    const level = Math.max(0.18, Math.min(0.9, prox)) * (occ ? 0.82 : 1.0);
    const rev: AudioNode = this.reverbNode || master;
    // Two staggered hollow sheet-metal duct bumps
    for (const [delay, freq] of [[0, 92], [0.29, 76]] as const) {
      const t = now + delay;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.48, t + 0.22);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = occ ? 165 : 210;
      bp.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.28 * level, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(bp);
      const panned = this.applySpatialPan(bp, spatial?.pan);
      panned.connect(g);
      g.connect(master);
      g.connect(rev);
      osc.start(t);
      osc.stop(t + 0.28);
    }
    if (this.noiseBuffer) {
      const scrape = ctx.createBufferSource();
      scrape.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(occ ? 720 : 980, now + 0.06);
      bp.frequency.linearRampToValueAtTime(occ ? 320 : 420, now + 0.62);
      bp.Q.value = 5.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now + 0.06);
      g.gain.linearRampToValueAtTime(0.14 * level, now + 0.24);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
      scrape.connect(bp);
      const panned = this.applySpatialPan(bp, spatial?.pan);
      panned.connect(g);
      g.connect(master);
      g.connect(rev);
      scrape.start(now + 0.06);
      scrape.stop(now + 0.72);
    }
  }

  /** Heavy steel grate crash + booming floor landing when Denis drops out of a vent. */
  public playVentDrop(prox = 0.8, spatial?: { pan?: number; occluded?: boolean }) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const occ = Boolean(spatial?.occluded);
    const now = ctx.currentTime;
    const level = Math.max(0.25, Math.min(1.0, prox)) * (occ ? 0.8 : 1.0);
    const rev: AudioNode = this.reverbNode || master;
    // Grate clang
    for (const [freq, gain] of [[310, 0.22], [587, 0.14], [114, 0.36]] as const) {
      const osc = ctx.createOscillator();
      osc.type = freq < 150 ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.42, now + 0.45);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = occ ? (freq < 150 ? 220 : 880) : freq < 150 ? 280 : 1400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(gain * level, now + 0.009);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
      osc.connect(lp);
      const panned = this.applySpatialPan(lp, spatial?.pan);
      panned.connect(g);
      g.connect(master);
      g.connect(rev);
      osc.start(now);
      osc.stop(now + 0.6);
    }
    if (this.noiseBuffer) {
      const crash = ctx.createBufferSource();
      crash.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(occ ? 920 : 1850, now);
      lp.frequency.exponentialRampToValueAtTime(occ ? 170 : 220, now + 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime(0.32 * level, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      crash.connect(lp);
      const panned = this.applySpatialPan(lp, spatial?.pan);
      panned.connect(g);
      g.connect(master);
      g.connect(rev);
      crash.start(now);
      crash.stop(now + 0.6);
    }
  }

  /** Subtle rising Alien: Isolation tension bow/shriek when Denis pauses and spots a glimpse. */
  public playSuspicionSting(strength = 0.7) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const level = Math.max(0.18, Math.min(0.85, strength));
    const rev: AudioNode = this.reverbNode || master;
    for (const [f0, f1, type] of [
      [184, 212, 'sawtooth'],
      [276, 304, 'triangle'],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.linearRampToValueAtTime(f1, now + 0.65);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now);
      bp.frequency.linearRampToValueAtTime(1180, now + 0.55);
      bp.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.11 * level, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
      osc.connect(bp);
      bp.connect(g);
      g.connect(master);
      g.connect(rev);
      osc.start(now);
      osc.stop(now + 0.96);
    }
  }

  public playBulbPop() {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const rev: AudioNode = this.reverbNode || master;
    // Sharp electric snap
    const snap = ctx.createBufferSource();
    snap.buffer = this.noiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1800;
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.exponentialRampToValueAtTime(0.32, now + 0.006);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    snap.connect(hp);
    hp.connect(sg);
    sg.connect(master);
    sg.connect(rev);
    snap.start(now);
    snap.stop(now + 0.18);
    // Falling glass tinkle bursts
    for (let i = 0; i < 4; i++) {
      const t = now + 0.14 + i * 0.075 + Math.random() * 0.04;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 2800 + Math.random() * 2400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(0.045, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      osc.connect(g);
      g.connect(rev);
      osc.start(t);
      osc.stop(t + 0.1);
    }
  }

  public playPowerCut() {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const rev: AudioNode = this.reverbNode || master;
    // Heavy breaker slam + descending ballast power-down whine
    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(110, now);
    thud.frequency.exponentialRampToValueAtTime(34, now + 0.36);
    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.001, now);
    tg.gain.exponentialRampToValueAtTime(0.34, now + 0.012);
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    thud.connect(tg);
    tg.connect(master);
    tg.connect(rev);
    thud.start(now);
    thud.stop(now + 0.5);

    const drop = ctx.createOscillator();
    drop.type = 'sawtooth';
    drop.frequency.setValueAtTime(220, now);
    drop.frequency.exponentialRampToValueAtTime(42, now + 1.35);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(820, now);
    lp.frequency.exponentialRampToValueAtTime(140, now + 1.3);
    const dg = ctx.createGain();
    dg.gain.setValueAtTime(0.001, now);
    dg.gain.linearRampToValueAtTime(0.11, now + 0.05);
    dg.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    drop.connect(lp);
    lp.connect(dg);
    dg.connect(master);
    drop.start(now);
    drop.stop(now + 1.5);
  }

  public playGrateClank(heavy: boolean) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    const freqs = heavy ? [240, 382, 610] : [275, 440];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'square' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.72, now + (heavy ? 0.24 : 0.14));
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = f * 1.4;
      bp.Q.value = 3.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.exponentialRampToValueAtTime((heavy ? 0.12 : 0.065) / (idx + 1), now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.26 : 0.16));
      osc.connect(bp);
      bp.connect(g);
      this.route(g, 0.25);
      osc.start(now);
      osc.stop(now + 0.28);
    });
  }

  public playHeartbeatPulse(strength = 0.65) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    for (const [offset, pitch, vol] of [
      [0, 58, 0.24],
      [0.19, 46, 0.16],
    ] as const) {
      const t = now + offset;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(pitch, t);
      osc.frequency.exponentialRampToValueAtTime(28, t + 0.16);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.exponentialRampToValueAtTime(vol * strength, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.25);
    }
  }

  public playBreathPuff(heavy = false) {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(heavy ? 760 : 620, now);
    bp.frequency.linearRampToValueAtTime(420, now + (heavy ? 0.55 : 0.42));
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(heavy ? 0.095 : 0.042, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.62 : 0.46));
    src.connect(bp);
    bp.connect(g);
    g.connect(master);
    src.start(now);
    src.stop(now + 0.66);
  }

  public playUiSound(kind: 'click' | 'toggle_on' | 'toggle_off' | 'tab' | 'tick') {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.disposed) return;

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (kind === 'tick') {
      if (nowMs - this.lastUiTickMs < 52) return;
      this.lastUiTickMs = nowMs;
    } else {
      if (nowMs - this.lastUiSoundMs < 24) return;
      this.lastUiSoundMs = nowMs;
    }

    const now = ctx.currentTime;
    const playTone = (
      type: OscillatorType,
      freqStart: number,
      freqEnd: number,
      duration: number,
      gainPeak: number,
      delay = 0,
    ) => {
      const t = now + delay;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t + duration);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + duration + 0.01);
    };

    const playSnap = (centerFreq: number, q: number, duration: number, gainPeak: number, delay = 0) => {
      if (!this.noiseBuffer) return;
      const t = now + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(centerFreq, t);
      bp.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0008, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
      src.connect(bp);
      bp.connect(g);
      g.connect(master);
      src.start(t);
      src.stop(t + duration + 0.01);
    };

    if (kind === 'tick') {
      playTone('triangle', 1120, 620, 0.022, 0.048);
      playSnap(2400, 3.2, 0.016, 0.032);
    } else if (kind === 'tab') {
      playTone('triangle', 760, 440, 0.045, 0.095);
      playSnap(1900, 2.5, 0.022, 0.055);
    } else if (kind === 'toggle_on') {
      playTone('square', 340, 210, 0.03, 0.055);
      playTone('triangle', 540, 880, 0.052, 0.11, 0.012);
      playSnap(2600, 2.2, 0.024, 0.075);
    } else if (kind === 'toggle_off') {
      playTone('square', 320, 175, 0.03, 0.05);
      playTone('triangle', 680, 360, 0.055, 0.098, 0.01);
      playSnap(1550, 2.2, 0.024, 0.068);
    } else {
      // Crisp industrial button click
      playTone('triangle', 460, 200, 0.048, 0.115);
      playSnap(2200, 2.0, 0.026, 0.08);
    }
  }

  public dispose() {
    this.disposed = true;
    this.menuDesired = false;
    this.menuToken++;
    this.stopMenuSources(true);
    this.stopTapeVoice();
    this.stopCharacterVoice();
    this.stopPlayerFootsteps();
    if (this.activeClickSource) {
      try {
        this.activeClickSource.stop();
        this.activeClickSource.disconnect();
      } catch {
        // already stopped
      }
      this.activeClickSource = null;
    }
    for (const osc of this.activeClickOscs) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeClickOscs = [];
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
    this.lastLoopTargets.clear();
    if (this.menuBusGain) {
      try {
        this.menuBusGain.disconnect();
      } catch {
        // ignore
      }
      this.menuBusGain = null;
    }
    for (const tid of this.preloadTimers) {
      window.clearTimeout(tid);
    }
    this.preloadTimers = [];
    for (const n of [
      this.reverbNode,
      this.reverbFilter,
      this.reverbGain,
      this.voiceReverbNode,
      this.voiceReverbGain,
      this.voiceEchoIn,
      this.voiceEchoOut,
      this.masterGain,
    ]) {
      try {
        n?.disconnect();
      } catch {
        // ignore
      }
    }
    this.reverbNode = null;
    this.reverbFilter = null;
    this.reverbGain = null;
    this.voiceReverbNode = null;
    this.voiceReverbGain = null;
    this.voiceEchoIn = null;
    this.voiceEchoOut = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.currentAcousticSpace = null;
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
    this.menuFailed = false;
  }
}
