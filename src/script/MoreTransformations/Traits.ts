export default function Traits(core: typeof maplebirch): void {
  const forms = core.get('MoreTransformations')!;
  const trait = (key: string, colour: string, has: () => boolean, title = 'Transformation Traits') => ({
    title,
    colour,
    has,
    name: () => core.t('deadwood-reblooms:' + key + ':name'),
    text: () => core.t('deadwood-reblooms:' + key + ':text')
  });
  const ability = (key: string, colour: string) => trait('Traits:' + key, colour, () => isTransformationPartEnabled('traits', key));
  const animal = (key: string, colour: string) => trait('Traits:' + key, colour, () => V.maplebirch.transformation[key].level >= 6);
  core.tool.patch.traits.add(
    ability('hooves', 'def'),
    ability('sweatblood', 'tealhair'),
    animal('horse', 'softbrown'),
    ability('deep_diver', 'blue'),
    ability('finned_limbs', 'lblue'),
    animal('whale', 'lblue'),
    ability('ravenFeathers', 'black'),
    animal('raven', 'black'),
    trait('Traits:ominousVoice', 'black', () => forms.raven.omen),
    trait('Traits:foxfire', 'teal', () => forms.foxfire),
    ...['undying', 'desire', 'restless', 'undead'].map(key => trait('Traits:' + key, 'silver', () => forms.undead.active)),
    trait('coincave:trait:delver', 'teal', () => V.MoreTransformations.treasure.returns > 0 && !V.MoreTransformations.treasure.bound, 'General Traits'),
    trait('Traits:springglow', 'green', () => V.MoreTransformations.shrine.harvests >= 3, 'General Traits')
  );
}
