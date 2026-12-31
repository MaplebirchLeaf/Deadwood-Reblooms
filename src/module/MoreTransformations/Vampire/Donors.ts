import yaml from '@/assets/MoreTransformations/donors.yaml';
import type { Partner } from '../../Romance/Courtship';
import type Vampire from '../Vampire';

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

  private present(name: string): boolean {
    const mod = maplebirch.get('DeadwoodReblooms')!;
    if (V.passage === home) return V.NPCList[0]?.fullDescription === name && mod.link('Deadwood Reblooms Property Home');
    switch (name) {
      case 'Robin':
        return V.location === 'home';
      case 'Sydney':
        return V.phase === 1 && T.sydney_location === 'temple' && V.sydney_templeWork === 'pray' && mod.link('Temple');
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
    if (
      V.passage === 'Deadwood Reblooms Vampire Request' ||
      !this.lines[name] ||
      V.combat ||
      V.eventforced ||
      V.nextPassage ||
      V.nextPassageCheck ||
      V.statFreeze ||
      V.replayScene ||
      V.frozenValues ||
      V.possessed
    )
      return;
    const npc = C.npc[name];
    if (npc.init !== 1 || (npc.state !== 'active' && !(name === 'Whitney' && npc.state === 'rescued')) || V.ivoryWraith.mimic.npc === name || !this.present(name)) return;
    if (name === 'Robin' && (V.robin.hurt.daysLeft || V.robin.punishment.current !== 'none')) return;
    if (name === 'Sydney' && V.daily.sydney?.punish) return;
    const last = maplebirch.npc.memory(name).recall(blood);
    if (last?.data === 'bitten' || last?.data === 'defensive') return 'bite';
    if (this.vampire.witness.pending(name)) return 'talk';
    if (npc.love < (name === 'Whitney' ? 15 : 35)) return;
    if (this.vampire.fangs && this.vampire.blood < 750 && !(last && (Time.date.timeStamp - last.at < day || this.drained(name)))) return 'ask';
    if (this.vampire.witness.walk(name)) return 'walk';
  }

  private willing(name: string): boolean {
    const npc = C.npc[name];
    const lover = isLoveInterest(name);
    const court = maplebirch.get('Romance')?.courtship;
    switch (name) {
      case 'Robin':
        return npc.trauma < 20 && npc.love >= (lover && V.robin.romance ? 55 : 75);
      case 'Sydney':
        return npc.love >= (lover && V.sydneyromance === 1 ? 70 : 100);
      case 'Whitney':
        return lover && npc.love >= 25;
      case 'Kylar':
        return npc.love >= (V.kylar.romance ? 50 : 75);
      case 'Wren':
        return npc.trust >= 40 && !!court?.together(name);
      case 'Mason':
        return !!court?.together(name) && !court.mason.reserved && V.passage === home;
      case 'Charlie':
        return npc.rapport >= 50 && !!court?.together(name);
      case 'Remy':
      case 'Avery':
        return false;
      default:
        return npc.love >= (lover ? 55 : 75);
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
    if (!this.vampire.fangs || this.vampire.blood >= 750 || (last?.data !== 'offer' && last?.data !== 'again') || last.at !== Time.date.timeStamp) return false;
    if (excess) {
      if (!this.thirsty || !this.bitten(name)) return false;
    } else if (!memory.record(blood, 'fed', Time.date.midnight.timeStamp)) return false;
    this.vampire.feed(excess ? 300 : 160);
    return true;
  }
}
