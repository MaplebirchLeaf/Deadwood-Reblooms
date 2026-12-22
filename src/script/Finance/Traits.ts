export default function Traits(core: typeof maplebirch): void {
  const { company, casino, industry, donations } = core.get('Finance')!;
  const { shareholders } = company;
  const trait = (id: string, colour: string, has: () => boolean, title = 'Special Traits') => ({
    title,
    name: () => core.t('deadwood-reblooms:finance:trait:' + id + ':name'),
    text: () => core.t('deadwood-reblooms:finance:trait:' + id + ':text'),
    colour,
    has
  });
  core.tool.patch.traits.add(
    trait('ascended', 'purple', () => company.ascension.active, '???'),
    trait('buyout', 'lblue', () => V.Finance.orphanage.pc_bought_out),
    trait('dealer', 'teal', () => casino.practised, 'Knowledge Traits'),
    trait('cardsharp', 'purple', () => casino.cardsharp, 'Knowledge Traits'),
    trait('supplier', 'teal', () => industry.reputation > 0),
    trait('patron', 'green', () => donations.customers.length > 0),
    trait('board', 'teal', () => shareholders.director && !shareholders.controller),
    trait('controller', 'green', () => shareholders.controller),
    trait('executive', 'gold', () => company.executive)
  );
}
