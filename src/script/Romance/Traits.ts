import traits from '../DeadwoodReblooms/Traits';

export default function Traits(core: typeof maplebirch): void {
  const trait = traits(core, 'romance', 'NPC Traits');
  core.tool.patch.traits.add(
    trait('solidarity', 'green', () => V.Romance.robin.self_rent && !V.Romance.robin.both_rent && !V.Romance.robin.bailey_defeated),
    trait('protected', 'teal', () => V.Romance.robin.both_rent && !V.Romance.robin.bailey_defeated),
    trait('free', 'lblue', () => V.Romance.robin.bailey_defeated),
    trait('scar', 'black', () => core.get('Romance')!.kylar.lostLamb.reward),
    trait('shared', 'wraith', () => V.Romance.robin.temple.dual_promise),
    ...[false, true].map(broken => {
      const vow = trait(broken ? 'broken' : 'promise', broken ? 'red' : 'blue', () => (V.player.virginity.temple !== true) === broken, 'General Traits');
      return {
        ...vow,
        replace: broken ? /^(?:Broken Promise:|破碎的承诺：)/ : /^(?:Rite of Promise:|承诺仪式：)/,
        name: () => (V.Romance.robin.temple.temple_promised ? vow.name() : '')
      };
    })
  );
}
