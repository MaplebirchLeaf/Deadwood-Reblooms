import Debug from '@/module/DeadwoodReblooms/Debug';
import Invitations from '@/module/DeadwoodReblooms/Invitations';
import yaml from '@/assets/MoreTransformations/donors.yaml';
import type { Partner } from '../../Romance/Courtship';
import type Vampire from '../Vampire';

const request = 'Deadwood Reblooms Vampire Request';
const blood = 'deadwood-reblooms:blood';
const day = 86400;
const home = 'Deadwood Reblooms Property Evening Together';
const sites: Record<string, string> = {
  'Temple Sydney': 'Sydney',
  'Manor Kylar': 'Kylar',
  'Whitney Home Enter': 'Whitney',
  'Cabin Eden Actions': 'Eden',
  'Farm Rest': 'Alex',
  'Mason Pond Chat': 'Mason',
  'Smuggler Pub Wren Approach': 'Wren',
  'Smuggler Pub Wren': 'Wren',
  'Riding School': 'Remy',
  'Dance Studio': 'Charlie'
};

export default class Donors {
  public readonly sites = [...Object.keys(sites), home];
  public readonly lines = maplebirch.yaml.load(yaml) as Record<string, Record<string, [string, string]>>;

  public constructor(private readonly vampire: Vampire) {}

  // 战斗按天限次。主动供血和贪饮从实际饮血时起算，事后谈话不重置恢复期。
  public drained(name: string): boolean {
    const now = Time.date.timeStamp;
    const today = Time.date.midnight.timeStamp;
    return maplebirch.npc
      .memory(name)
      .history(blood, now - 7 * day)
      .some(entry => {
        if (entry.data === 'bitten') return now - entry.at < 7 * day;
        if (entry.data === 'fed') return now - entry.at < 3 * day;
        return entry.id === today;
      });
  }

  public bitten(name: string, defensive = false): boolean {
    if (!maplebirch.npc.memory(name).record(blood, defensive ? 'defensive' : 'bitten', Time.date.midnight.timeStamp)) return false;
    if (!defensive) maplebirch.SugarCube.Wikifier.wikifyEval(`<<npcincr "${name}" love -5>>`);
    return true;
  }

  public person(passage: string): string | undefined {
    if (passage === home) return maplebirch.get('Finance')?.realEstate.currentCompanion?.id;
    return sites[passage];
  }

  private menu(name: string): boolean {
    const mod = maplebirch.get('DeadwoodReblooms')!;
    if (V.passage === home) return V.NPCList[0]?.fullDescription === name && mod.link('Deadwood Reblooms Property Home');
    switch (name) {
      case 'Robin':
        return V.location === 'home';
      case 'Sydney':
        return mod.link('Temple');
      case 'Kylar':
        return mod.link('Kylar Chat');
      case 'Whitney':
        return !whitneyHasFriendsOver() && mod.link('Whitney Chat');
      case 'Eden':
        return mod.link('Eden Cabin');
      case 'Alex':
        return V.phase === 1 && mod.link('Farm Work') && mod.link('Farm Rest');
      default: {
        const court = maplebirch.get('Romance')?.courtship;
        return !!court?.familiar(name as Partner) && court.here(name as Partner);
      }
    }
  }

  public action(name: string): string | undefined {
    if (T.kinReunion || (V.passage === home && V.passagePrev === 'Deadwood Reblooms Property Household')) return;
    if (V.passage === request || !Debug.allows(request) || !this.lines[name] || !Invitations.routine(name) || !this.menu(name)) return;
    const npc = C.npc[name];
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall(blood);
    if (last?.data === 'bitten' || last?.data === 'defensive') return 'bite';
    if (this.vampire.witness.pending(name)) return 'talk';
    const kin = maplebirch.get('NPCTransformations')?.kin;
    if (kin?.stage(name)) return 'kin';
    // 治愈后的休养期沿用供血间隔，家中见面仍可提起近况。
    if (kin?.lines.names.includes(name)) {
      const lastDose = memory.recall('deadwood-reblooms:kin');
      if (lastDose && (lastDose.data === 'cured' || lastDose.data === 'averted') && Time.date.timeStamp - lastDose.at < 3 * day) return;
    }
    if (npc.love < 35) return;
    if (this.vampire.fangs && this.vampire.blood < 750 && !(last && (Time.date.timeStamp - last.at < day || this.drained(name))) && Invitations.present(name, 5)) return 'ask';
    if (this.vampire.witness.walk(name)) return 'walk';
    if (kin?.familiar(name)) return 'kin';
  }

  public willing(name: string): boolean {
    const npc = C.npc[name];
    const lover = Invitations.partner(name);
    const court = maplebirch.get('Romance')?.courtship;
    switch (name) {
      case 'Robin':
        return lover && !V.robin.hurt.daysLeft && npc.trauma < 20 && npc.love >= 80;
      case 'Sydney':
        return lover && npc.love >= 80 && (Invitations.sydneyStatus.startsWith('corrupt') || V.templePromised === 'Sydney');
      case 'Whitney':
        return lover && npc.love >= 80 && this.thirsty;
      case 'Kylar':
        return lover && npc.rage < 60 && npc.love >= 60;
      case 'Wren':
        return npc.trust >= 70 && !!court?.together(name) && this.thirsty;
      case 'Mason':
        return !!court?.together(name) && !court.mason.reserved && V.passage === home && this.thirsty;
      case 'Charlie':
        return npc.rapport >= 75 && !!court?.together(name) && this.thirsty;
      case 'Remy':
      case 'Avery':
        return false;
      case 'Eden':
        return lover && npc.love >= 65;
      default:
        return lover && npc.love >= 85 && this.thirsty;
    }
  }

  public ask(name: string): void {
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall(blood);
    const action = this.action(name);
    if (action === 'bite') {
      memory.record(blood, last?.data === 'bitten' ? 'angry' : 'defence');
    } else if (action === 'ask') {
      const again = memory.history(blood).some(entry => entry.data === 'fed');
      memory.record(blood, !this.willing(name) ? 'refuse' : again ? 'again' : 'offer');
    }
  }

  public get thirsty(): boolean {
    return this.vampire.blood < 250;
  }

  public drink(name: string, excess = false): boolean {
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall(blood);
    if (
      !Invitations.routine(name, 5) ||
      maplebirch.get('NPCTransformations')?.kin.stage(name) ||
      !this.vampire.fangs ||
      this.vampire.blood >= 750 ||
      (last?.data !== 'offer' && last?.data !== 'again') ||
      last.at !== Time.date.timeStamp
    )
      return false;
    if (excess) {
      if (!this.thirsty || !this.bitten(name)) return false;
    } else if (!memory.record(blood, 'fed', Time.date.midnight.timeStamp)) return false;
    this.vampire.feed(excess ? 300 : 160);
    return true;
  }
}
