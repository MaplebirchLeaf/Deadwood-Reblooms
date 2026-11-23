export default function CompanyAscension(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-ascension-proposal-link', passage: 'Skyscraper Party 11' },
    { widget: 'deadwood-reblooms-ascension-dream', passage: 'Skyscraper Dream 4' },
    { widget: 'deadwood-reblooms-ascension-awakening', passage: 'Skyscraper Ascend' },
    { widget: 'deadwood-reblooms-ascension-gwylan', passage: 'Gwylan Talk Struggles Lust' }
  );
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-ascension-audience-link'], passage: 'Office Lobby' },
    { widget: [-1, 'deadwood-reblooms-ascension-jordan-link'], passage: 'Temple Jordan' }
  );
  maplebirch.tool.addTo('Journal', 'deadwood-reblooms-ascension-journal');
  maplebirch.tool.patch.traits.add({
    title: 'Special Traits',
    name: () => maplebirch.t('deadwood-reblooms:finance:trait:ascended:name'),
    colour: 'sub',
    has: () => !!V.Finance?.company && maplebirch.get('Finance')!.company.ascension.active,
    text: () => maplebirch.t('deadwood-reblooms:finance:trait:ascended:text')
  });
}
