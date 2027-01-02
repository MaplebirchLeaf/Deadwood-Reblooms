import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Temple.yaml';
import convertTemple from '@/migrations/Temple';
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

  // 清晨换日。三天共用相邻两次掷点，同一处整晚不重抽。
  public unrest(site?: 'elk' | 'jetty' | 'van' | 'crate' | 'kiln'): number | undefined {
    const { state, hunt, offspring, necklace } = V.ivoryWraith;
    if (V.quietus || hunt.sentAway || hunt.progress || V.possessed) return;
    const mod = this.core.get('DeadwoodReblooms')!;
    if (this.debug.unrest !== undefined && ['Temple', 'Finance', 'Skyscraper', 'StreetLife'].some(name => mod.debug.testing(name))) return this.debug.unrest;
    if (!state) return;
    const day = Math.floor((Time.date.timeStamp - 6 * TimeConstants.secondsPerHour) / TimeConstants.secondsPerDay);
    let pressure = Time.isBloodMoon() ? 6 : 0;
    for (let i = 0; i < 3; i++) pressure += mod.rand(`ivory:${day - i}`).int(0, 3);
    if (V.world_corruption_hard >= 10 || V.world_corruption_soft >= 60) pressure++;
    if (V.avery_fate === 'ascended') pressure++;
    if (state === 'haunt' || state === 'despair') pressure++;
    if (V.museumAntiques?.antiques.antiqueivorynecklace === 'notFound') {
      if (V.Temple.necklace.returned_once) pressure--;
    } else if (necklace.takenBy === 'pc') pressure += V.Temple.necklace.retaken ? 3 : 1;
    if (offspring.status === 'sold' || offspring.status === 'dead') pressure += 2;
    const reign = this.core.get('Finance') && V.Finance.company.ascension.reign;
    if (reign && reign.night >= 0 && day >= reign.night && day - reign.night <= 2) pressure += 2;
    const level = pressure >= 12 ? 2 : pressure >= 7 ? 1 : 0;
    if (site && mod.rand(`ivory:${day}:${site}`).int(1, 12) > [1, 4, 10][level]) return;
    return level;
  }

  public preInit(): void {
    this.core.on(':variable', source => {
      if (source === 'backComp') convertTemple();
      this.core.utils.fill(V, { Temple: this.defaults.state });
    });
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Temple: Temple;
  }
}

export default Temple;
