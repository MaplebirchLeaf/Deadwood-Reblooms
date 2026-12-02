import Module from './Module';
import Achievements from './Achievements';
import Jobs from './StreetLife/Jobs';
import Bounties from './StreetLife/Bounties';
import Bailey from './StreetLife/Bailey';
import Heist from './StreetLife/Heist';
import SmugglerPub from './StreetLife/SmugglerPub';
import Races from './StreetLife/Races';
import Stories from './StreetLife/Stories';
import Weapons from './StreetLife/Weapons';

export interface StreetLifeState {
  reputation: number;
  jobs: Jobs['state'];
  bounties: Bounties['state'];
  bailey: Bailey['state'];
  heist: Heist['state'];
  smuggler_pub: SmugglerPub['state'];
  races: Races['state'];
  stories: Stories['state'];
  ammo: Record<keyof Weapons['ammunition'], number>;
  smoke_bombs: number;
  alley_instinct: number;
}

/** 街头口碑独立于警方证据，原版委托的贡献只读取，不重复增加原版计数。 */
export default class StreetLife extends Module {
  public readonly jobs = new Jobs(this);
  public readonly bounties = new Bounties(this);
  public readonly bailey = new Bailey(this);
  public readonly heist = new Heist(this);
  public readonly smugglerPub = new SmugglerPub(this);
  public readonly races = new Races(this);
  public readonly stories = new Stories(this);
  public readonly weapons = new Weapons(this.core);

  public constructor(core: typeof maplebirch) {
    super(core, 'StreetLife');
  }

  public override preInit(): void {
    super.preInit();
    Achievements(this.core, 'StreetLife');
    this.core.on(':passagestart', () => {
      this.races.enterPassage();
    });
  }

  public get reputation(): number {
    return Math.clamp(V.StreetLife.reputation + Math.min(100, (Number(V.pub_task_stat) || 0) * 5), 0, 100);
  }

  public get alleyInstinct(): boolean {
    return V.StreetLife.alley_instinct >= 3;
  }

  public set reputation(value: number) {
    // 存档字段保存相对原版贡献的增减，封顶后仍能正确结算损失。
    V.StreetLife.reputation = Math.clamp(value, 0, 100) - Math.min(100, (Number(V.pub_task_stat) || 0) * 5);
  }

  public get available(): boolean {
    return !V.combat && !V.replayScene && !V.statFreeze && !V.frozenValues && !V.possessed && !V.eventforced && !V.nextPassage && !V.nextPassageCheck && !window.isPregnancyEnding() && V.exposed <= 0;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly StreetLife: StreetLife;
  }
}
