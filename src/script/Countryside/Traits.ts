import traits from '../DeadwoodReblooms/Traits';
import type { Subject } from '@/module/Countryside/Lessons';

export default function Traits(core: typeof maplebirch): void {
  const knowledge = traits(core, 'countryside', 'Knowledge Traits');
  const trait = (id: Subject, colour: string) => knowledge(id, colour, () => V.Countryside?.knowledge.includes(id));
  core.tool.patch.traits.add(trait('mushrooms', 'tangerine'), trait('bees', 'gold'), trait('berries', 'green'), trait('wine', 'purple'));
}
