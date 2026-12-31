import type { Module } from '@scml-dol-maplebirch/types';
import convertStreetLife from '@/migrations/StreetLife';
import yaml from '@/assets/State/StreetLife.yaml';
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
import PubCards, { type PubCardsState } from './StreetLife/PubCards';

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
  retirement: { since: number; crimes: number } | null;
  pub_cards: PubCardsState;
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
  public readonly cards: PubCards;
  public readonly debug = new Debug(this);

  public constructor(public readonly core: typeof maplebirch) {
    this.defaults = core.yaml.load(yaml) as StreetLifeState;
    this.cards = new PubCards(this);
  }

  public preInit(): void {
    this.core.on(':variable', source => {
      if (source === 'backComp') convertStreetLife();
      this.core.utils.fill(V, { StreetLife: this.defaults });
    });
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
      ['load', 'cart'].includes(V.StreetLife.stage) ||
      this.jobs.moved
    );
  }

  public get reputation(): number {
    return Math.clamp(V.StreetLife.reputation + Math.min(100, V.pub_task_stat * 5), 0, 100);
  }

  public set reputation(value: number) {
    V.StreetLife.reputation = Math.clamp(value, 0, 100) - Math.min(100, V.pub_task_stat * 5);
  }

  public checkBothSides(): void {
    // 船钟是后续所有劫案的前置，兰德里在分账时才记下。格兰特的报信费不算赏金。
    const { npc } = this.core;
    if (npc.memory('Grant').has('deadwood-reblooms:bounty-paid') && npc.memory('Landry').has('deadwood-reblooms:bell') && this.crew.contacts.length === 2) {
      this.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Playing Both Sides');
    }
  }

  public checkRetirement(): void {
    const period = V.StreetLife?.retirement;
    if (!period || V.replayScene || V.statFreeze || V.frozenValues) return;
    const crimes = window.crimeSumCountHistory();
    const now = Time.date.timeStamp;
    if (period.crimes !== crimes || now < period.since) {
      V.StreetLife.retirement = { since: now, crimes };
    } else if (now - period.since >= 30 * TimeConstants.secondsPerDay) {
      this.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Going Straight');
      V.StreetLife.retirement = null;
    }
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
