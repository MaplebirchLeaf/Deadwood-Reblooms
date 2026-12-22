export default function Traits(core: typeof maplebirch): void {
  const { company } = core.get('Finance')!;
  const { shareholders } = company;
  const t = (key: string) => core.t('deadwood-reblooms:finance:trait:' + key);
  const rank = () => (company.executive ? 'executive' : shareholders.controller ? 'controller' : 'board');
  const trait = (title: string, id: string, colour: string, has: () => boolean) => ({
    title,
    name: () => t(id + ':name'),
    text: () => t(id + ':text'),
    colour,
    has
  });
  core.tool.patch.traits.add(
    trait('???', 'ascended', 'red', () => company.ascension.active),
    trait('Special Traits', 'buyout', 'gold', () => V.Finance.orphanage.pc_bought_out),
    {
      title: 'Special Traits',
      name: () => t(rank() + ':name'),
      text: () =>
        [company.executive && t('executive:text'), shareholders.controller && t('controller:text'), (shareholders.director || shareholders.controller) && t('board:text')]
          .filter(Boolean)
          .join(lanSwitch(' ', '')),
      colour: () => (company.executive ? 'gold' : shareholders.controller ? 'green' : 'teal'),
      has: () => company.executive || shareholders.controller || shareholders.director
    }
  );
}
