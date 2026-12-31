import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Temple.yaml';
import Virgo from './Temple/Virgo';
import Allowance from './Temple/Allowance';
import Choir, { type TempleChoirState } from './Temple/Choir';
import Duties, { type TempleDutiesState } from './Temple/Duties';
import Captivity, { type CaptivityState } from './Temple/Captivity';
import TempleDebug from './Temple/Debug';

/** 遗物调查归入根模块存档，不依赖罗宾或庄园路线。 */
export interface TempleState {
  captivity: CaptivityState;
  virgo: '' | 'watch' | 'keeper' | 'sealed';
  choir: TempleChoirState;
  duties: TempleDutiesState;
  necklace: {
    returned_once: boolean;
    retaken: number;
    reclaimed: boolean;
    clothed: boolean;
    known: boolean;
    prepared: boolean;
    attempt_day: number;
    stage: string;
  };
}

class Temple implements Module {
  public readonly allowance = new Allowance();
  public readonly choir = new Choir();
  public readonly duties = new Duties();
  public readonly virgo = new Virgo(this);
  public readonly captivity = new Captivity(this);
  public readonly defaults: { state: TempleState };
  public readonly debug = new TempleDebug(this);

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as typeof this.defaults;
  }

  // 每天清晨换一次波动，跨过午夜的同一场血月共用一次掷点。
  public get unrest(): number {
    const mod = this.core.get('DeadwoodReblooms')!;
    if (this.debug.unrest !== undefined && ['Temple', 'Finance', 'Skyscraper', 'StreetLife'].some(name => mod.debug.testing(name))) return this.debug.unrest;
    const { state, hunt, offspring } = V.ivoryWraith;
    if (!state || hunt.sentAway || hunt.progress || V.possessed) return 0;
    const day = Math.floor((Time.date.timeStamp - 6 * 3600) / TimeConstants.secondsPerDay);
    const roll = mod.rand(`ivory:${day}`).int(0, 9);
    const reign = this.core.get('Finance') && V.Finance.company.ascension.reign;
    let pressure = roll + (Time.isBloodMoon() ? 6 : 0);
    if (V.world_corruption_hard >= 10 || V.world_corruption_soft >= 60) pressure++;
    if (V.avery_fate === 'ascended') pressure++;
    if (reign && (reign.guest || reign.alert)) pressure++;
    if (state === 'haunt' || state === 'despair') pressure += V.Temple.necklace.retaken ? 2 : 1;
    if (offspring.status === 'sold' || offspring.status === 'dead') pressure += 2;
    return pressure >= 12 ? 2 : pressure >= 8 ? 1 : 0;
  }

  public preInit(): void {
    this.core.on(':variable', () => this.core.utils.fill(V, { Temple: this.defaults.state }));
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Temple: Temple;
  }
}

export default Temple;
