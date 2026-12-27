import type { Subject } from '@/module/Countryside/Lessons';

export default function Traits(core: typeof maplebirch): void {
  const { apiary, orchard } = core.get('Countryside')!;
  const trait = (id: Subject, colour: string, skilled?: () => boolean) => {
    const key = `deadwood-reblooms:countryside:trait:${id}:`;
    return {
      title: 'Knowledge Traits',
      colour,
      name: () => core.t(key + 'name'),
      text: () => core.t(key + (V.Countryside && skilled?.() ? 'skilled' : 'text')),
      has: () => V.Countryside?.knowledge.includes(id)
    };
  };
  core.tool.patch.traits.add(
    trait('mushrooms', 'tangerine'),
    trait('bees', 'gold', () => apiary.skilled),
    trait('berries', 'green'),
    trait('wine', 'purple', () => orchard.winery.skilled)
  );
}
