import type { Module } from '@scml-dol-maplebirch/types';
import achievements from '@/assets/BirdTower/achievements.json';
import Debug from './BirdTower/Debug';
import Windbreak from './BirdTower/Windbreak';
import Flock from './BirdTower/Flock';
import { BIRD_TOWER_FLIGHT_AGE, type BirdTowerTrait, type HawkChild } from './BirdTower/Growth';

export interface BirdTowerState {
  seen: {
    fledgling: boolean;
    subadult: boolean;
    immature: boolean;
    adopted_hunt: boolean;
    nestling_danger: boolean;
    orphan_nest: boolean;
    milk: boolean;
  };
  nest: {
    windbreak: 'unseen' | 'planned' | 'built';
    auto_feed: boolean;
  };
  ring: {
    kept: number;
    hint: number;
    taken?: true;
  };
  daily: {
    at_tower: boolean;
    moor_event: boolean;
    hunt_ask: boolean;
    windbreak_fed: boolean;
    windbreak_care: boolean;
  };
  feeding: {
    ids: number[];
    spent: number;
    remaining: number;
    waiting: number[];
  };
  scene: {
    moor_ids: number[];
    ids: number[];
    actors: number[];
  };
  hunt: {
    result?: { mark: string; prey: { followers: number[]; caught: number[]; left?: number } | null; [key: string]: unknown };
    ids: number[];
    leader: number | null;
    shown: { north: boolean; east: boolean; south: boolean; west: boolean };
  };
}

class BirdTower extends Flock implements Module {
  public readonly windbreak = new Windbreak(this);
  public readonly debug = new Debug(this);
  public returned: { id: number; loot: string }[] = [];

  public preInit(): void {
    const { core, defaults } = this;
    core.on(':variable', () => {
      core.utils.fill(V, { BirdTower: defaults });
    });
    for (const { id, ...config } of achievements) core.tool.patch.feats.add(id, config);
    const key = 'deadwood-reblooms:birdtower:trait:falconer';
    core.tool.patch.traits.add({
      title: 'Special Traits',
      colour: 'green',
      has: () => this.falconer,
      name: () => core.t(key + ':name'),
      text: () => core.t(key + ':text')
    });
    this.debug.register();
    core.dynamic.State.add('gate', 'deadwood-reblooms-birdtower-return', {
      extra: { passage: ['Bird Tower'] },
      cond: () => !V.replayScene && !V.statFreeze && !V.frozenValues,
      action: () => {
        const children = this.all;
        for (const child of children) this.growth.init(child);
        this.returned = this.returnHunters(children);
      },
      output: 'deadwood-reblooms-birdtower-hunters-return'
    });
    core.dynamic.State.add('gate', 'deadwood-reblooms-birdtower-build', {
      extra: { passage: ['Bird Tower Build'] },
      cond: () => !V.replayScene && !V.statFreeze && !V.frozenValues,
      output: 'deadwood-reblooms-birdtower-nest-growth'
    });
    core.dynamic.Time.add('onDay', 'deadwood-reblooms-birdtower-day', {
      exact: true,
      action: data => {
        const day = TimeConstants.secondsPerDay;
        const previous = Math.floor((data.prevDate?.timeStamp ?? Time.date.timeStamp - day) / day);
        this.growth.day(Math.floor(Time.date.timeStamp / day) - previous, (previous + 1) * day);
      }
    });
    core.dynamic.Time.add('onAfter', 'deadwood-reblooms-birdtower-hunt', {
      action: ({ diffSeconds = 0 }) => {
        if (V.replayScene || V.statFreeze || V.frozenValues || diffSeconds <= 0 || !V.childRecords?.length) return;
        const minute = TimeConstants.secondsPerMinute;
        for (const child of V.childRecords as HawkChild[]) {
          if (child.species !== 'hawk' || child.development.activity !== 'hunting') continue;
          const dev = child.development;
          if (dev.timer) dev.timer = Math.max(0, Math.round(dev.timer * minute) - diffSeconds) / minute;
        }
      }
    });
  }

  public get hunt(): BirdTowerState['hunt'] {
    return this.state.hunt;
  }

  public get recognisesCamp(): boolean {
    return Memories.Remy.has('cameToAlexFarm') || Memories.Remy.has('keptPcAtUndergroundFarm') || Memories.Remy.has('metAfterAveryCardGame') || V.livestock.intro !== undefined;
  }

  public get leaderTrait(): BirdTowerTrait | 'none' {
    const leader = this.hunt.leader;
    return leader === null ? 'none' : (this.party.find(child => child.childId === leader)?.development.trait ?? 'none');
  }

  public resetHunt(): void {
    this.state.hunt = clone(this.defaults.hunt);
  }

  public get party(): HawkChild[] {
    return this.hunt.ids.map(id => V.childRecords![id] as HawkChild | undefined).filter((child): child is HawkChild => child?.species === 'hawk' && childIsBorn(child));
  }

  public get capacity(): number {
    const party = this.party.length;
    return 3 + party + (party > 0 && this.falconer ? 1 : 0);
  }

  public get falconer(): boolean {
    const seen = V.BirdTower?.seen;
    return !!seen && (seen.adopted_hunt || (seen.subadult && seen.immature));
  }

  public get adoptee(): HawkChild | undefined {
    const child: HawkChild | undefined = V.childRecords?.[V.orphanHawkChildId];
    if (child?.species !== 'hawk' || child.bornDate == null) return;
    const { adoptedDate, location } = child.development;
    if (adoptedDate == null || (location !== 'tower' && location !== 'otherNest')) return;
    if (adoptedDate - child.bornDate >= BIRD_TOWER_FLIGHT_AGE * TimeConstants.secondsPerDay) return child;
  }

  public selectTrait(trait: BirdTowerTrait): number {
    T.bird_candidate_ids = this.party.filter(child => child.development.trait === trait).map(child => child.childId);
    T.length = T.bird_candidate_ids.length;
    return T.length;
  }

  public startHunt(mode: 'invite' | 'moor' = 'invite'): number[] {
    if (mode === 'invite' && (this.state.daily.hunt_ask || Time.dayState === 'night' || Weather.bloodMoon)) return [];
    const ids = this.at('otherNest')
      .filter(child => child.development.activity !== 'hunting')
      .map(child => child.childId);
    if (!ids.length) return [];
    const adoptee = mode === 'invite' && !this.falconer ? this.adoptee : undefined;
    const reserved = adoptee ? ids.indexOf(adoptee.childId) : -1;
    if (mode === 'invite' && reserved < 0 && this.random.int(1, 4) !== 1) return [];
    this.resetHunt();
    if (mode === 'invite') this.state.daily.hunt_ask = true;
    const total = this.random.int(1, ids.length);
    if (reserved >= 0) this.hunt.ids.push(ids.splice(reserved, 1)[0]);
    for (let i = this.hunt.ids.length; i < total; i++) {
      const id = this.random.pluck(ids)!;
      this.hunt.ids.push(id);
      if (mode === 'moor') {
        const child = V.childRecords![id] as HawkChild;
        child.development.activity = 'hunting';
        child.development.timer = 30;
      }
    }
    return this.hunt.ids;
  }

  public trainAdoptee(): HawkChild | undefined {
    if (this.falconer || !(V.bird.hunts.lootAmount > 0) || V.replayScene || V.statFreeze || V.frozenValues) return;
    const child = this.adoptee;
    if (!child || !this.hunt.ids.includes(child.childId) || child.development.activity === 'hunting') return;
    this.state.seen.adopted_hunt = true;
    return child;
  }

  private returnHunters(flock: HawkChild[]): { id: number; loot: string }[] {
    this.state.daily.at_tower = true;
    const children = flock.filter(child => {
      const { activity, timer, location } = child.development;
      return ['tower', 'otherNest'].includes(location ?? '') && activity === 'hunting' && timer === 0;
    });
    return children.map(child => {
      child.development.timer = undefined;
      child.development.activity = 'rest';
      let loot: string;
      if (child.development.hunt_loot !== undefined) {
        loot = child.development.hunt_loot;
        child.development.hunt_loot = undefined;
      } else if (this.needsFood(child)) {
        loot = 'lurkers';
      } else {
        const pool = ['nothing', 'junk', 'materials', 'valuables', 'lurkers'];
        loot = this.random.pick(pool)!;
      }
      if (loot === 'materials') {
        const pool = ['leaves', 'sticks', 'fabric', 'wood'];
        loot = this.random.pick(pool)!;
      } else if (loot === 'valuables') {
        const pool = ['watch', 'ring', 'necklace', 'bracelet'];
        loot = this.random.pick(pool)!;
      }
      const eating = loot === 'lurkers' && this.needsFood(child);
      if (eating) this.eat(child);
      if (['watch', 'ring', 'necklace', 'bracelet'].includes(loot)) V.bird.materials.valuables[loot] = (V.bird.materials.valuables[loot] ?? 0) + 1;
      else if (loot !== 'nothing' && !eating) V.bird.materials[loot] = (V.bird.materials[loot] ?? 0) + 1;
      return { id: child.childId, loot };
    });
  }

  public get prey(): { followers: number[]; caught: number[] } {
    const followers = this.party.filter(child => child.childId !== this.hunt.leader).map(child => child.childId);
    return { followers, caught: followers.slice(0, this.random.int(0, followers.length)) };
  }

  public hungryParty(loot: number): number {
    const available = Math.max(0, Math.min(Math.floor(loot), V.bird.materials.lurkers));
    const eating = this.party.filter(child => this.needsFood(child)).slice(0, available);
    for (const child of eating) this.eat(child);
    T.bird_candidate_ids = eating.map(child => child.childId);
    V.bird.materials.lurkers -= eating.length;
    return eating.length;
  }

  public get hasOrphan(): boolean {
    const id = V.orphanHawkChildId;
    return id !== undefined && this.party.some(child => child.childId === id);
  }

  public settleOrphanRing(choice: 'antique' | 1 | 2): void {
    const { ring, seen } = this.state;
    const hunt = V.bird?.hunts;
    if (!seen.orphan_nest || !this.hasOrphan || !hunt?.loot || ring.taken || ring.kept || V.replayScene || V.statFreeze || V.frozenValues) return;

    if (choice === 'antique') {
      if (V.museumAntiques?.antiques?.antiquegoldring !== 'notFound') return;
      this.core.SugarCube.Wikifier.wikifyEval('<<museumAntiqueStatus "antiquegoldring" "found">>');
      V.antiqueMoney += 1500;
      ring.taken = true;
      ring.hint = 2;
    } else {
      ring.kept = choice;
      ring.hint = 1;
    }
    hunt.weight += 0.2;
    hunt.lootAmount += 1;
  }

  public pickLeader(): void {
    const hunt = this.hunt;
    const party = this.party;
    const leader = party.find(child => ['dominant', 'clever'].includes(child.development.trait ?? '')) ?? (party.length ? party[this.random.int(0, party.length - 1)] : undefined);
    hunt.leader = leader?.childId ?? null;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly BirdTower: BirdTower;
  }
}

export default BirdTower;
