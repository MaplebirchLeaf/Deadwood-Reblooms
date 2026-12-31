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
    return (
      V.MoreTransformations.vampire.cellar &&
      !V.moor_hunt &&
      Time.hour >= 18 &&
      !pcAreArmsBound('both') &&
      this.vampire.level >= 5 &&
      ((this.vampire.fangs && this.vampire.moor.hunt) || this.vampire.moor.elder || this.vampire.moor.pursued) &&
      this.free(name, 120)
    );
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
    return this.pending(name) === scene && maplebirch.npc.memory(name).record(told, undefined, scene);
  }
}
