import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/MoreTransformations.yaml';
import convertTransformations from '@/migrations/MoreTransformations';
import Achievements from './MoreTransformations/Achievements';
import Shrine, { type ShrineState } from './MoreTransformations/Shrine';
import Horse from './MoreTransformations/Horse';
import Whale from './MoreTransformations/Whale';
import Raven, { type RavenState } from './MoreTransformations/Raven';
import Undead, { type HarbourState } from './MoreTransformations/Undead';
import Vampire, { type VampireState } from './MoreTransformations/Vampire';
import Wings from './MoreTransformations/Wings';
import Debug from './MoreTransformations/Debug';
import type { TreasureState } from './MoreTransformations/Undead/Coins';

export interface MoreTransformationsState {
  whale: Record<'rest' | 'swim' | 'dive' | 'seconds', number>;
  vampire: VampireState;
  harbour: HarbourState;
  treasure: TreasureState;
  raven: RavenState;
  shrine: ShrineState;
}

export default class MoreTransformations implements Module {
  public readonly horse = new Horse();
  public readonly whale = new Whale();
  public readonly raven = new Raven(this);
  public readonly undead = new Undead();
  public readonly vampire = new Vampire(this);
  public readonly shrine = new Shrine(this);
  public readonly debug = new Debug(this);
  public readonly defaults: MoreTransformationsState;

  public constructor(private readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as MoreTransformationsState;
  }

  public get day(): number {
    return Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) - Math.floor(Time.startDate.timeStamp / TimeConstants.secondsPerDay);
  }

  public get foxfire(): boolean {
    return V.angel >= 6 && V.fox >= 6;
  }

  public get crimsonFeast(): boolean {
    return this.vampire.level >= 4 && V.demon >= 6;
  }

  public preInit(): void {
    const { core, defaults } = this;
    core.on(':variable', source => {
      core.utils.fill(V, { MoreTransformations: defaults });
      if (source === 'backComp') convertTransformations(V.MoreTransformations);
    });
    core.dynamic.Time.add('onDay', 'deadwood-reblooms-transformations', {
      exact: true,
      action: () => {
        const { whale, shrine } = V.MoreTransformations;
        Object.assign(whale, defaults.whale);
        Object.assign(shrine.daily, defaults.shrine.daily);
      }
    });
    for (const form of [this.horse, this.whale, this.raven, this.undead, this.vampire]) form.apply(core);
    core.char.use('pre', Wings.pre, ['main', 'combatMainPc']);
    core.char.use('post', Wings.restore, 'main');
    Achievements(core);
  }

  public loadInit(): void {
    // 停用模块时框架会移除转化，重新启用后按尚未归还的金币恢复诅咒。
    if (V.MoreTransformations?.treasure?.bound && !this.undead.active && !V.statFreeze && !V.frozenValues && !V.replayScene) this.core.char.transformation.setTransform('undead', 1);
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly MoreTransformations: MoreTransformations;
  }
}
