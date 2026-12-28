import type { Module } from '@scml-dol-maplebirch/types';
import convertStreetLife from '@/migrations/StreetLife';
import yaml from '@/assets/State/StreetLife.yaml';
import feats from '@/assets/StreetLife/achievements.json';
import reactions from '@/assets/StreetLife/reactions.yaml';
import Reactions from './DeadwoodReblooms/Reactions';
import Payment from './Finance/Banking/Payment';
import Crew from './StreetLife/Crew';
import Jobs, { type Stage, type Shift } from './StreetLife/Jobs';
import Freight, { type Consignment } from './StreetLife/Freight';
import Missing, { type Slip } from './StreetLife/Missing';
import Inquiry from './StreetLife/Inquiry';
import Bounties, { type Bounty } from './StreetLife/Bounties';
import DockHeist, { type Heist } from './StreetLife/Heist';
import Raids, { type Raid } from './StreetLife/Raids';
import Weapons from './StreetLife/Weapons';
import Hunters from './StreetLife/Hunters';
import Races, { type RaceRecord } from './StreetLife/Races';
import Debug from './StreetLife/Debug';

export interface StreetLifeState {
  shooting: number;
  ammo: Record<string, number>;
  hunted_until: number;
  races: RaceRecord;
  reputation: number;
  stage: Stage;
  shift: Shift | null;
  freight: Consignment | null;
  bounty: Bounty | null;
  slip: Slip | null;
  heist: Heist | null;
  raid: Raid | null;
}

export default class StreetLife implements Module {
  public readonly defaults: StreetLifeState;
  public readonly price = Payment.price;
  public readonly weapons = new Weapons(this);
  public readonly hunters = new Hunters(this);
  public readonly races = new Races(this);
  public readonly crew = new Crew(this);
  public readonly jobs = new Jobs(this);
  public readonly freight = new Freight(this);
  public readonly missing = new Missing(this);
  public readonly bounties = new Bounties(this);
  public readonly heist = new DockHeist(this);
  public readonly inquiry = new Inquiry(this);
  public readonly raids = new Raids(this);
  public readonly reactions = new Reactions(reactions);
  public readonly debug = new Debug(this);

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as StreetLifeState;
  }

  public preInit(): void {
    for (const { id, ...config } of feats) this.core.tool.patch.feats.add(id, config);
    this.core.on(':variable', source => {
      if (source === 'backComp') convertStreetLife();
      this.core.utils.fill(V, { StreetLife: this.defaults });
    });
    this.core.npc.add({ nam: 'Wren' }, { important: () => C.npc.Wren.trust > 0 });
    this.core.npc.addStats({
      trust: {
        position: 1,
        name: () => lanSwitch('Trust', '信任'),
        value: () => T.npcData.trust,
        maxValue: 300,
        activeIcon: 'img/misc/icon/wren/trust.png',
        color: 'gold',
        requirements: () => T.npcData.nam === 'Wren' && !(V.ivoryWraith.mimic.pcSawThrough && V.ivoryWraith.mimic.npc === 'Wren')
      }
    });
    this.debug.register();
  }

  public get available(): boolean {
    return (
      !V.combat &&
      !V.eventforced &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      V.exposed <= 0 &&
      V.stress < V.stressmax &&
      !V.worn.face.type.includes('gag') &&
      !window.pcAreArmsBound('both')
    );
  }

  public get busy(): boolean {
    return (
      !!V.StreetLife.races.run ||
      !!V.StreetLife.raid ||
      !!V.StreetLife.heist ||
      !!V.StreetLife.bounty ||
      this.freight.escorting ||
      !!V.StreetLife.shift ||
      ['load', 'cart', 'people', 'cargo', 'both'].includes(V.StreetLife.stage)
    );
  }

  public get reputation(): number {
    return Math.clamp(V.StreetLife.reputation + Math.min(100, V.pub_task_stat * 5), 0, 100);
  }

  public set reputation(value: number) {
    V.StreetLife.reputation = Math.clamp(value, 0, 100) - Math.min(100, V.pub_task_stat * 5);
  }

  public get grant(): boolean {
    return (C.npc.Grant.init === 0 || C.npc.Grant.state === 'active') && this.core.npc.Schedule.get('Grant').location === 'police_station';
  }

  public get cooperating(): boolean {
    return this.core.npc.memory('Grant').has('cooperating');
  }

  public get wanted(): boolean {
    return window.crimeSumCurrent() >= 1000;
  }

  public get landry(): boolean {
    return Memories.Landry.has('metPcAtPub') && C.npc.Landry.state === 'active';
  }

  public get mickey(): boolean {
    return V.mickeyPub >= 2 && (!V.pubfame || (V.pubfame.status === 'ready' && !V.pubfame.intro));
  }

  public get wren(): boolean {
    return (
      Memories.Wren.has('metPcAtSmugglerPub') &&
      C.npc.Wren.state === 'active' &&
      [1, 7].includes(Time.weekDay) &&
      Time.dayState === 'dusk' &&
      !(V.wren.heist.tonight && !V.wren.heist.tonight.pcArrived && Time.hour >= 19)
    );
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly StreetLife: StreetLife;
  }
}
