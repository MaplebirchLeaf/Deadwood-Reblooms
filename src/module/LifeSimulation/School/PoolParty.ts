import Invitations from '@/module/DeadwoodReblooms/Invitations';
const companions = ['Robin', 'Whitney', 'Kylar', 'Sydney'] as const;
type PoolPartyCompanion = (typeof companions)[number];

export interface PoolPartyState {
  selected: PoolPartyCompanion | null;
  reply: 'accept' | 'refuse' | 'decline' | null;
  companions: PoolPartyCompanion[];
  scenes: string[];
}

const meetingPlaces: Record<string, string> = { library: 'School Library', canteen: 'Canteen', rear_courtyard: 'School Rear Courtyard' };

export default class PoolParty {
  public constructor(private readonly core: typeof maplebirch) {}

  // 原版中午才清除进场标记，实际散场是 6:00。
  private get active(): boolean {
    const stage = V.weekly.schoolNightPoolParty;
    return stage === 'intro' || (Time.dayState === 'night' && ['discover', 'admission', 'changingRoom', 'party'].includes(stage));
  }

  public get companions(): PoolPartyCompanion[] {
    return this.active ? V.LifeSimulation.pool_party.companions.filter(name => this.available(name)) : [];
  }

  private available(name: PoolPartyCompanion): boolean {
    const npc = C.npc[name];
    if (npc.init !== 1 || !window.isLoveInterest(name) || ['prison', 'dungeon', 'pillory'].includes(npc.state)) return false;
    switch (name) {
      case 'Robin': {
        const robin = this.core.get('Romance')?.robin;
        return robin ? robin.available && !robin.schedule.temple() : V.robin.punishment.current === 'none' && V.robin.hurt.daysLeft === 0;
      }
      case 'Kylar':
        return npc.state === 'active' && !Invitations.kylarBusy;
      case 'Sydney': {
        const sydney = this.core.get('Romance')?.sydney;
        return V.daily.sydney.punish !== 1 && !sydney?.templeStay && !sydney?.estateVisitActive;
      }
      case 'Whitney':
        return true;
    }
  }

  // 只在原版已显示该人物的分支发出邀请。悉尼的日程由所在段落计算。
  private present(name: PoolPartyCompanion): boolean {
    const passage = this.core.passage.title;
    switch (name) {
      case 'Robin':
        return (
          (passage === "Robin's Room Entrance" && T.uniqueoptions === false && this.core.npc.Schedule.get('Robin').location === 'orphanage') ||
          (passage === 'History Classroom' && V.schoolstate === 'lunch' && V.robin.school.historyClassStatus === 'nextToPc')
        );
      case 'Whitney':
        return passage === 'School Front Courtyard';
      case 'Kylar':
        return meetingPlaces[this.core.npc.Schedule.get('Kylar').location] === passage;
      case 'Sydney':
        return meetingPlaces[T.sydney_location] === passage || (passage === 'Temple' && T.sydney_location === 'temple' && V.sydney_templeWork === 'pray');
    }
  }

  public get reachable(): PoolPartyCompanion[] {
    if (V.weekly.schoolNightPoolParty !== 'intro' || V.combat || V.statFreeze || V.replayScene || V.exposed > 0 || V.stress >= V.stressmax || V.worn.face.type.includes('gag')) return [];
    if (Time.hour === 23 && Time.minute >= 50) return [];
    return companions.filter(name => !this.hasScene('asked:' + name) && this.present(name) && this.available(name));
  }

  private reply(name: PoolPartyCompanion): PoolPartyState['reply'] {
    const npc = C.npc[name];
    switch (name) {
      case 'Robin':
        return npc.trauma < 60 && npc.love >= 60 ? 'accept' : 'refuse';
      case 'Whitney':
        return npc.love >= 21 ? 'accept' : 'refuse';
      case 'Kylar':
        return npc.love >= 60 ? 'accept' : 'refuse';
      case 'Sydney':
        if (npc.purity >= 50) return 'decline';
        return npc.corruption >= 30 ? 'accept' : 'refuse';
    }
  }

  public invite(name: PoolPartyCompanion): boolean {
    if (!this.reachable.includes(name)) return false;
    const party = V.LifeSimulation.pool_party;
    party.scenes.push('asked:' + name);
    party.selected = name;
    party.reply = this.reply(name);
    if (party.reply === 'accept') {
      party.companions.push(name);
      if (name === 'Robin') this.adjust(name, 'love', 1);
    }
    return true;
  }

  public once(key: string): boolean {
    if (this.hasScene(key)) return false;
    V.LifeSimulation.pool_party.scenes.push(key);
    return true;
  }

  public hasScene(key: string): boolean {
    return V.LifeSimulation.pool_party.scenes.includes(key);
  }

  public get open(): boolean {
    return V.weekly.schoolNightPoolParty === 'party' && Time.dayState === 'night' && !V.replayScene && !V.statFreeze && !V.combat && V.stress < V.stressmax && !V.worn.face.type.includes('gag');
  }

  public attend(): boolean {
    if (!this.open || this.hasScene('greeting')) return false;
    const guests = this.companions.filter(name => this.reply(name) === 'accept');
    V.LifeSimulation.pool_party.companions = guests;
    if (!guests.length) return false;
    this.once('greeting');
    if (companions.every(name => guests.includes(name))) this.core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Pool Party Plus Ones');
    return true;
  }

  public get kylarRaging(): boolean {
    return C.npc.Kylar.rage >= 60 && this.companions.includes('Kylar');
  }

  public canTogether(name: PoolPartyCompanion): boolean {
    return this.open && !this.kylarRaging && this.companions.includes(name) && this.reply(name) === 'accept';
  }

  public get kylarPartners(): PoolPartyCompanion[] {
    const kylar = C.npc.Kylar;
    if (!this.hasScene('with:Kylar') || !this.canTogether('Kylar') || kylar.love < 80 || kylar.lust < 40 || kylar.dom > 30) return [];
    return this.companions.filter(name => (name === 'Robin' || name === 'Sydney') && this.canTogether(name) && (name !== 'Robin' || C.npc.Robin.trauma < 40));
  }

  public witnesses(except: readonly PoolPartyCompanion[]): PoolPartyCompanion[] {
    const witnesses = this.companions.filter(name => !except.includes(name));
    for (const name of witnesses) {
      if (name === 'Kylar') this.adjust(name, 'rage', 10);
      else this.adjust(name, 'love', -1);
      if (name === 'Robin' && C.npc.Robin.trauma >= 40) this.adjust(name, 'trauma', 2);
    }
    return witnesses;
  }

  private adjust(name: PoolPartyCompanion, stat: 'love' | 'rage' | 'trauma', amount: number): void {
    this.core.SugarCube.Wikifier.wikifyEval(`<<npcincr ${name} ${stat} ${amount}>>`);
  }

  public preInit(): void {
    // 在原版处理拒绝入场、昏倒、散场后清场。午夜仍是同一场派对。
    this.core.dynamic.State.add('append', 'deadwood-reblooms-pool-party-settle', {
      cond: () => {
        const party = V.LifeSimulation?.pool_party;
        return !!party && !V.replayScene && !V.statFreeze && !!(party.scenes.length || party.companions.length || party.selected) && !this.active;
      },
      action: () => {
        const party = V.LifeSimulation.pool_party;
        party.selected = null;
        party.reply = null;
        party.companions = [];
        party.scenes = [];
      }
    });
  }
}
