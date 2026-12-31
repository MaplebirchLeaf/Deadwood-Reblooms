import yaml from '@/assets/MoreTransformations/witness.yaml';
import Invitations from '../../DeadwoodReblooms/Invitations';
import Reactions from '../../DeadwoodReblooms/Reactions';
import type Vampire from '../Vampire';

const seen = 'deadwood-reblooms:witness';
const told = 'deadwood-reblooms:witness-talk';
type Scene = 'hunt' | 'escort' | 'bite';

export default class Witness extends Invitations {
  public readonly lines = new Reactions(yaml);

  public constructor(private readonly vampire: Vampire) {
    super();
  }

  public walk(name: string): boolean {
    if (name === 'Remy' || !V.MoreTransformations.vampire.cellar || V.moor_hunt || Time.hour < 18 || pcAreArmsBound('both') || this.vampire.level < 5) return false;
    const { moor } = this.vampire;
    if (V.location === 'deadwood_reblooms_home' && !Invitations.routine(name, 70)) return false;
    if (!maplebirch.get('NPCTransformations')?.kin.stage(name)) return ((this.vampire.fangs && moor.hunt) || moor.quarry || moor.pursued) && this.free(name, 120);
    if (!moor.pair(name, true)) return false;
    // 晚祷后在长椅上见到本人，出门和狩猎都得赶在回家前结束。
    if (name === 'Sydney' && V.passage === 'Temple Sydney') {
      const sydney = maplebirch.get('Romance')?.sydney;
      return (
        Time.hour === 21 &&
        Time.minute <= 50 &&
        T.sydney_location === 'temple' &&
        V.sydney_templeWork === 'pray' &&
        !sydney?.templeStay &&
        !sydney?.estateVisitActive &&
        !maplebirch.get('Finance')?.realEstate.outings.overlaps(name, 70)
      );
    }
    if (name === 'Kylar' && V.passage === 'Manor Kylar' && maplebirch.npc.Schedule.get(name).location === 'manor_bedroom') {
      return Time.hour * 60 + Time.minute + 70 <= 1440 && !maplebirch.get('Finance')?.realEstate.outings.overlaps(name, 70);
    }
    return this.free(name, 70);
  }

  public see(name: string, scene: Scene): void {
    if (this.lines.names.includes(name) && V.ivoryWraith.mimic.npc !== name && Invitations.partner(name)) {
      maplebirch.npc.memory(name).record(seen, undefined, scene);
    }
  }

  public combat(scene: 'escort' | 'bite', victim?: string): void {
    for (const { source, key, health, stun } of maplebirch.combat.companions.members) {
      if (source === 'named' && key !== victim && health > 0 && !stun) this.see(key, scene);
    }
  }

  // 同一件事只谈一次，见过的其他事留到下一次见面。供血间隔单独计算。
  public pending(name: string): Scene | undefined {
    const memory = maplebirch.npc.memory(name);
    const events = memory.history(seen);
    if (!events.length) return;
    const replies = memory.history(told);
    return events.find(event => !replies.some(reply => reply.id === event.id))?.id as Scene | undefined;
  }

  public talk(name: string, scene: Scene): boolean {
    return Invitations.routine(name) && this.pending(name) === scene && maplebirch.npc.memory(name).record(told, undefined, scene);
  }
}
