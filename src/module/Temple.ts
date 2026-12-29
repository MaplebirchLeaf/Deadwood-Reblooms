import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/Temple.yaml';
import feats from '@/assets/Temple/achievements.json';
import Virgo from './Temple/Virgo';
import Allowance from './Temple/Allowance';
import Choir, { type TempleChoirState } from './Temple/Choir';
import Duties, { type TempleDutiesState } from './Temple/Duties';
import TempleDebug from './Temple/Debug';

/** 遗物调查归入根模块存档，不依赖罗宾或庄园路线。 */
export interface TempleState {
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
  public readonly defaults: { state: TempleState };
  public readonly debug = new TempleDebug(this);

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as typeof this.defaults;
  }

  public preInit(): void {
    this.core.on(':variable', () => this.core.utils.fill(V, { Temple: this.defaults.state }));
    for (const { id, ...config } of feats) this.core.tool.patch.feats.add(id, config);
    this.debug.register();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Temple: Temple;
  }
}

export default Temple;
