import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/MoreTransformations.yaml';
import Achievements from './MoreTransformations/Achievements';
import Shrine, { type ShrineState } from './MoreTransformations/Shrine';
import Horse from './MoreTransformations/Horse';
import Whale from './MoreTransformations/Whale';
import Raven, { type RavenState } from './MoreTransformations/Raven';
import Undead, { type HarbourState } from './MoreTransformations/Undead';
import Debug from './MoreTransformations/Debug';
import type { TreasureState } from './MoreTransformations/Undead/Coins';

export interface MoreTransformationsState {
  whale: Record<'rest' | 'swim' | 'dive' | 'seconds', number>;
  harbour: HarbourState;
  treasure: TreasureState;
  raven: RavenState;
  shrine: ShrineState;
}

export default class MoreTransformations implements Module {
  public readonly horse = new Horse();
  public readonly whale = new Whale();
  public readonly raven = new Raven();
  public readonly undead = new Undead();
  public readonly shrine = new Shrine();
  public readonly debug = new Debug(this);
  public readonly defaults: MoreTransformationsState;

  public constructor(private readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as MoreTransformationsState;
  }

  public get foxfire(): boolean {
    return V.angel >= 6 && V.fox >= 6;
  }

  public preInit(): void {
    const { core, defaults } = this;
    core.on(':variable', () => core.utils.fill(V, { MoreTransformations: defaults }));
    core.dynamic.Time.add('onDay', 'deadwood-reblooms-transformations', {
      exact: true,
      action: () => {
        const { whale, shrine } = V.MoreTransformations;
        Object.assign(whale, defaults.whale);
        Object.assign(shrine.daily, defaults.shrine.daily);
      }
    });
    for (const form of [this.horse, this.whale, this.raven, this.undead]) form.apply(core);
    Achievements(core);
    this.debug.register();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly MoreTransformations: MoreTransformations;
  }
}
