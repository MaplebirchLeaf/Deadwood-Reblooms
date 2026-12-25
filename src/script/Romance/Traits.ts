export default function Traits(core: typeof maplebirch): void {
  const trait = (id: string, colour: string, has: () => boolean) => ({
    title: 'NPC Traits',
    name: () => core.t('deadwood-reblooms:romance:trait:' + id + ':name'),
    text: () => core.t('deadwood-reblooms:romance:trait:' + id + ':text'),
    colour,
    has
  });
  core.tool.patch.traits.add(
    trait('solidarity', 'green', () => V.Romance.robin.self_rent && !V.Romance.robin.both_rent && !V.Romance.robin.bailey_defeated),
    trait('protected', 'teal', () => V.Romance.robin.both_rent && !V.Romance.robin.bailey_defeated),
    trait('free', 'lblue', () => V.Romance.robin.bailey_defeated),
    trait('scar', 'black', () => core.get('Romance')!.kylar.lostLamb.reward),
    trait('shared', 'wraith', () => V.Romance.robin.temple.dual_promise),
    ...[false, true].map(broken => ({
      title: 'General Traits',
      replace: broken ? /^(?:Broken Promise:|破碎的承诺：)/ : /^(?:Rite of Promise:|承诺仪式：)/,
      name: () => {
        if (!V.Romance.robin.temple.temple_promised) return '';
        const title = broken ? core.tool.label('Broken Promise: ', '破碎的承诺：') : core.tool.label('Rite of Promise: ', '承诺仪式：');
        return title + (V.Romance.robin.temple.dual_promise ? core.tool.label('Robin and Sydney', '罗宾与悉尼') : core.auto('Robin'));
      },
      colour: broken ? 'red' : 'blue',
      has: () => (V.player.virginity.temple !== true) === broken,
      text: () => core.t('deadwood-reblooms:romance:promise:' + (broken ? 'broken' : V.Romance.robin.temple.dual_promise ? 'shared' : 'single'))
    }))
  );
}
