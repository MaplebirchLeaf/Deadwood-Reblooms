import traits from '../DeadwoodReblooms/Traits';

export default function Traits(core: typeof maplebirch): void {
  const forms = core.get('MoreTransformations')!;
  const trait = traits(core, 'moretransformations', 'Transformation Traits');
  const ability = (key: string, colour: string) => trait(key, colour, () => isTransformationPartEnabled('traits', key));
  const animal = (key: string, colour: string) => trait(key, colour, () => V.maplebirch.transformation[key].level >= 6);
  core.tool.patch.traits.add(
    trait('vampire', 'red', () => forms.vampire.active),
    trait('regeneration', 'red', () => forms.vampire.level >= 3),
    trait('scent', 'purple', () => forms.vampire.level >= 5),
    trait('dominion', 'red', () => forms.vampire.level >= 6),
    trait('crimsonFeast', 'lewd', () => forms.crimsonFeast),
    ability('hooves', 'def'),
    ability('sweatblood', 'tealhair'),
    animal('horse', 'softbrown'),
    ability('deep_diver', 'blue'),
    ability('finned_limbs', 'lblue'),
    animal('whale', 'lblue'),
    ability('ravenFeathers', 'black'),
    animal('raven', 'black'),
    trait('ominousVoice', 'black', () => forms.raven.omen),
    trait('foxfire', 'teal', () => forms.foxfire),
    ...['undying', 'desire', 'restless', 'undead'].map(key => trait(key, 'silver', () => forms.undead.active)),
    trait('delver', 'teal', () => V.MoreTransformations.treasure.returns > 0 && !V.MoreTransformations.treasure.bound, 'General Traits'),
    trait('springglow', 'green', () => V.MoreTransformations.shrine.harvests >= 3, 'General Traits')
  );
}
