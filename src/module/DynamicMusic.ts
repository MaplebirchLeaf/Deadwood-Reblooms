import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/DynamicMusic.yaml';
import Effects, { intimateContact } from './DynamicMusic/Effects';
import * as Config from './DynamicMusic/Config';

type AudioLayer = 'music' | 'place' | 'weather' | 'voice';
const AUDIO_PACK = 'deadwood-reblooms-audio';
const IMPORTS = 'deadwood-reblooms';

function voice(): string {
  if (Number(V.combat) !== 1) return '';
  if (Number(V.orgasmdown) >= 1) return 'climax';
  const max = Number(V.arousalmax) || 1;
  const ratio = (Number(V.arousal) || 0) / max;
  if (ratio < 0.15) return ratio >= 0.1 ? 'panting-fast' : ratio >= 0.05 ? 'panting-mid' : 'panting-slow';
  const speed = ratio >= 0.75 ? 'vfast' : ratio >= 0.5 ? 'fast' : ratio >= 0.25 ? 'mid' : 'slow';
  return `moans-${speed}`;
}
const fade = (layer: AudioLayer) => (layer === 'voice' ? 250 : 1500);

class DynamicMusic implements Module {
  private readonly defaults: {
    enabled: boolean;
    musicEnabled: boolean;
    ambienceEnabled: boolean;
    effectsEnabled: boolean;
    voiceEnabled: boolean;
    volume: number;
    ambienceVolume: number;
    effectsVolume: number;
    voiceVolume: number;
  };
  private config: Config.Settings | null = null;
  private loading: Promise<void> | null = null;
  public failed = false;
  public externalMusic: (() => boolean) | undefined = undefined;
  public onMixChange: (() => void) | undefined = undefined;
  private manual = false;
  private readonly desired: Record<AudioLayer, Config.Track | null> = { music: null, place: null, weather: null, voice: null };
  private syncing = new Set<AudioLayer>();
  private readonly ambient = new Map<AudioLayer, Config.Track>();
  private readonly variants = new Map<string, number>();
  private readonly effects: Effects;

  public constructor(private readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as typeof this.defaults;
    this.effects = new Effects(
      core,
      () => this.options?.enabled === true && (this.options.effectsEnabled !== false || this.options.voiceEnabled !== false) && this.config !== null,
      events => this.effect(events)
    );
  }

  private get options() {
    return typeof V === 'undefined' ? undefined : V.options?.maplebirch?.DynamicMusic;
  }

  public get installed(): boolean {
    return this.core.host.modLoader.modLoader?.getModZip(AUDIO_PACK) != null;
  }

  public active(layer: AudioLayer | 'effects'): boolean {
    if (layer === 'music' && this.manual) return true;
    if (layer === 'voice' && V.combat === 1 && V.orgasmdown >= 1) return !!this.config && this.options?.enabled === true && this.options.voiceEnabled !== false;
    if (layer === 'effects') return !!this.config && this.options?.enabled === true && this.options.effectsEnabled !== false && V.combat === 1;
    return this.desired[layer] !== null;
  }

  // 手动点播持续到播放器停止或读档，切换场景只更新其余声部。
  public async play(library: string, name: string): Promise<boolean | string> {
    if (this.externalMusic?.()) return false;
    this.manual = true;
    this.desired.music = null;
    this.onMixChange?.();
    const { audio } = this.core;
    const result = await audio.playFromMod(library, name);
    if (result === AUDIO_PACK) audio.PlayMode = 'loop_one';
    if (!result && !audio.CurrentTrack && audio.State !== 'loading') {
      this.manual = false;
      this.onMixChange?.();
    }
    return result;
  }

  private get state(): Config.State {
    const passage = this.core.passage.title;
    const street = V.StreetLife;
    let action = 'none';
    if (passage === 'Deadwood Reblooms Street Bounty' && street?.bounty?.stage === 'pursuit') action = 'pursuit';
    if (passage === 'Deadwood Reblooms Street Warehouse' && street?.heist?.stage === 'plan') action = 'heist';
    if (passage === 'Deadwood Reblooms Street Dock Result' && street?.heist?.stage === 'alarm') action = 'heist';
    if (passage === 'Deadwood Reblooms Street Dock Combat' && (street?.raid ?? street?.heist)?.stage === 'chase') action = 'pursuit';
    if (passage.startsWith('Deadwood Reblooms Street Bank ') && street?.raid?.id === 'bank' && street.raid.step !== 'ready') {
      action = street.raid.step === 'escape' ? 'pursuit' : 'heist';
    }
    if (
      V.location === 'pirate_ship' &&
      Weather.dayState === 'night' &&
      ['Pirate Deck', 'Deadwood Reblooms Pirate Raid', 'Deadwood Reblooms Pirate Raid Fight'].includes(passage) &&
      ['choice', 'fight_pending', 'fight'].includes(V.MoreTransformations?.harbour?.raid?.stage ?? '')
    ) {
      action = 'raid';
    }
    const target = V.NPCList?.[0];
    if (V.combat === 1 && V.ivoryWraith?.fight?.combatType) action = 'wraith';
    else if (V.combat === 1 && !V.stalk_end && (target?.state === 'pursuit' || target?.state === 'chased' || (target?.state === 'stalk' && V.feetuse === 'run'))) action = 'pursuit';
    else if (!V.combat && V.avery_mansion?.chase?.active && passage.startsWith('Mansion Chase ')) action = 'pursuit';
    else if (action === 'none' && V.combat === 1 && V.consensual === 1 && V.enemyno === 1 && target?.fullDescription && window.isLoveInterest(target.fullDescription)) action = 'romance';
    const state: Config.State = {
      combat: Number(V.combat) || 0,
      consensual: V.consensual === 1,
      contact: V.combat === 1 && intimateContact(),
      scene: 'unknown',
      action,
      location: String(V.location ?? '').toLowerCase(),
      passage,
      bus: String(V.bus ?? ''),
      outside: V.outside === 1,
      lightning: Weather.enableLightning === true,
      solarEclipse: Weather.solarEclipse === true,
      bloodMoon: Weather.bloodMoon === true,
      meteorShower: Weather.meteorShower === true,
      weather: Weather.current.name,
      precipitation: Weather.precipitation,
      dayState: Time.dayState,
      season: Time.season,
      rainproof: V.worn?.head?.type?.includes('rainproof') === true || V.worn?.handheld?.type?.includes('rainproof') === true,
      gender: String(V.player?.gender_appearance ?? 'f'),
      voice: voice()
    };
    state.scene = this.config?.scenes.find(rule => rule.when(state))?.scene ?? 'unknown';
    return state;
  }

  private async load(): Promise<void> {
    try {
      const pack = this.core.host.modLoader.modLoader?.getModZip(AUDIO_PACK);
      const file = pack?.zip.file('dynamic-music.json');
      if (!file || !pack) throw new Error('Audio pack has no dynamic-music.json');
      const config = Config.parse(JSON.parse(await file.async('string')), path => pack.zip.file(path) != null);
      const playlist = await this.core.audio.getPlaylist(AUDIO_PACK);
      playlist.setMode('loop_one');
      for (const track of config.music) {
        const item = playlist.tracks.find(item => item.audioName === track.file.slice(6).replace(/\.[^.]+$/, ''));
        if (item) {
          if (track.title) item.title = track.title;
          if (track.artist) item.artist = track.artist;
        }
      }
      this.config = config;
    } catch (error) {
      this.failed = true;
      this.core.audio.log('Dynamic music config could not be loaded', 'WARN', error);
    } finally {
      this.loading = null;
    }
    if (this.config) this.refresh();
  }

  private async sync(layer: AudioLayer): Promise<void> {
    const syncing = this.syncing;
    if (syncing.has(layer)) return;
    syncing.add(layer);
    const { audio } = this.core;
    try {
      let desired: Config.Track | null;
      // 各层分别收敛。同曲刷新复用请求，关闭后不会启动晚到的音轨。
      do {
        desired = this.desired[layer];
        try {
          if (layer === 'music') {
            if (this.manual) return;
            const name = desired?.file.slice(6).replace(/\.[^.]+$/, '');
            if (!name) {
              if (audio.CurrentTrack?.modName === AUDIO_PACK) audio.stop();
            } else if (audio.CurrentTrack?.modName !== AUDIO_PACK || audio.CurrentTrack.audioName !== name) {
              await audio.playFromMod(AUDIO_PACK, name);
            }
          } else if (desired === null) {
            audio.ambience.stop(fade(layer), `${AUDIO_PACK}:${layer}`);
            this.ambient.delete(layer);
          } else {
            const mix = layer === 'voice' ? (this.options?.voiceVolume ?? this.defaults.voiceVolume) : (this.options?.ambienceVolume ?? this.defaults.ambienceVolume);
            const volume = mix * desired.volume;
            if ((await audio.ambience.play(AUDIO_PACK, desired.file, volume, fade(layer), `${AUDIO_PACK}:${layer}`)) && this.syncing === syncing) {
              this.ambient.set(layer, desired);
              const currentVolume = (layer === 'voice' ? (this.options?.voiceVolume ?? this.defaults.voiceVolume) : (this.options?.ambienceVolume ?? this.defaults.ambienceVolume)) * desired.volume;
              if (currentVolume !== volume) audio.ambience.setVolume(currentVolume, 100, `${AUDIO_PACK}:${layer}`);
            }
          }
        } catch (error) {
          audio.log(`Dynamic ${layer} could not be played (${desired?.file}): ${String(error)}`, 'WARN', error);
        }
      } while (this.syncing === syncing && this.desired[layer] !== desired);
    } finally {
      syncing.delete(layer);
    }
  }

  private effect(events: ReadonlySet<string>): void {
    const options = this.options;
    if (!options?.enabled || !this.config) return;
    const state = this.state;
    const rule = this.config.effects.find(({ event, when }) => events.has(event) && (event === 'voice-climax' ? options.voiceEnabled : options.effectsEnabled) !== false && when(state));
    if (!rule) return;
    const { event } = rule;
    const vocal = event === 'voice-climax';
    const mix = vocal ? (options.voiceVolume ?? this.defaults.voiceVolume) : (options.effectsVolume ?? this.defaults.effectsVolume);
    const index = this.variants.get(event) ?? 0;
    const file = rule.files[index % rule.files.length];
    void this.core.audio.effects
      .play(AUDIO_PACK, file, { volume: mix * rule.volume, channel: vocal ? 'voice' : 'action', cooldownMs: rule.cooldown })
      .then(played => {
        if (played && rule.files.length > 1) this.variants.set(event, (index + 1) % rule.files.length);
      })
      .catch(error => this.core.audio.log(`Dynamic effect could not be played (${event}, ${file})`, 'WARN', error));
  }

  public refresh(): void {
    const options = this.options;
    const { audio } = this.core;
    const external = this.externalMusic?.();
    if (this.manual && external) {
      this.manual = false;
      audio.stop();
    }
    if (!this.installed) return;
    const enabled = options?.enabled === true;
    if (enabled && !this.config) {
      if (!this.failed && !this.loading) this.loading = this.load();
      return;
    }
    const state = enabled ? this.state : null;
    this.desired.music = state && !this.manual && !external && options?.musicEnabled !== false ? (this.config?.music.find(track => track.when(state)) ?? null) : null;
    for (const layer of ['place', 'weather', 'voice'] as const) {
      const audible = layer === 'voice' ? options?.voiceEnabled !== false : options?.ambienceEnabled !== false;
      this.desired[layer] = state && audible ? (this.config?.ambience.find(track => track.layer === layer && track.when(state)) ?? null) : null;
      if (!this.desired[layer] && this.syncing.has(layer)) audio.ambience.stop(fade(layer), `${AUDIO_PACK}:${layer}`);
      void this.sync(layer);
    }
    if (options) audio.setModVolume(AUDIO_PACK, options.volume);
    if (!this.manual && this.desired.music === null && this.syncing.has('music') && audio.ActivePlaylist?.name === AUDIO_PACK) audio.stop();
    if (!enabled || options?.effectsEnabled === false) audio.effects.stop(AUDIO_PACK, 'action');
    if (!enabled || options?.voiceEnabled === false || state?.voice !== 'climax') audio.effects.stop(AUDIO_PACK, 'voice');
    this.onMixChange?.();
    void this.sync('music');
  }

  public setVolume(value: number): void {
    const options = this.options;
    if (!options) return;
    options.volume = Math.clamp(Number(value) || 0, 0, 1);
    this.core.audio.setModVolume(AUDIO_PACK, options.volume);
  }

  public setAmbienceVolume(value: number): void {
    const options = this.options;
    if (!options) return;
    options.ambienceVolume = Math.clamp(Number(value) || 0, 0, 1);
    for (const [layer, track] of this.ambient) {
      if (layer === 'voice') continue;
      this.core.audio.ambience.setVolume(options.ambienceVolume * track.volume, 100, `${AUDIO_PACK}:${layer}`);
    }
  }

  public setVoiceVolume(value: number): void {
    const options = this.options;
    if (!options) return;
    options.voiceVolume = Math.clamp(Number(value) || 0, 0, 1);
    if (!options.voiceVolume) this.core.audio.effects.stop(AUDIO_PACK, 'voice');
    const track = this.ambient.get('voice');
    if (track) this.core.audio.ambience.setVolume(options.voiceVolume * track.volume, 100, `${AUDIO_PACK}:voice`);
  }

  public setEffectsVolume(value: number): void {
    const options = this.options;
    if (!options) return;
    options.effectsVolume = Math.clamp(Number(value) || 0, 0, 1);
    if (!options.effectsVolume) this.core.audio.effects.stop(AUDIO_PACK, 'action');
  }

  public preInit(): void {
    this.core.var.options.define('DynamicMusic', this.defaults);
    if (this.installed) this.effects.install();
    this.core.tool.onInit(() => {
      setup.maplebirch.content.push('<<deadwood-reblooms-dynamic-music-player>>');
      if (this.installed && !this.loading && !this.config) this.loading = this.load();
    });
    const { audio } = this.core;
    this.core.on(':audio', event => {
      if (this.manual && (event.type === 'stop' || event.type === 'error') && !audio.CurrentTrack && audio.State !== 'loading') {
        this.manual = false;
        this.onMixChange?.();
      }
    });
    this.core.on(
      ':onLoad',
      () => {
        // 新档可能还要播放同一首。上个存档未完成的请求不能阻塞它或清空它的标记。
        this.syncing = new Set();
        this.manual = false;
        this.desired.music = null;
        this.variants.clear();
        this.ambient.clear();
        const library = audio.CurrentTrack?.modName ?? audio.ActivePlaylist?.name;
        if (library === AUDIO_PACK || library === IMPORTS) audio.stop();
        if (!this.installed) return;
        for (const layer of ['place', 'weather', 'voice'] as const) {
          this.desired[layer] = null;
          audio.ambience.stop(0, `${AUDIO_PACK}:${layer}`);
        }
        audio.effects.stop(AUDIO_PACK);
      },
      'DynamicMusic audio load'
    );
    if (!this.installed) return;
    this.core.on(':passageinit', () => this.core.audio.effects.stop(AUDIO_PACK), 'DynamicMusic effects navigation');
    this.core.on(':options', () => this.refresh(), 'DynamicMusic options');
    this.core.on(':passagedisplay', () => this.refresh(), 'DynamicMusic');
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly DynamicMusic: DynamicMusic;
  }
}

export default DynamicMusic;
