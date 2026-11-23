import CompanyAvery from './Avery';
import CompanyAscension from './Ascension';

export default function Company(maplebirch: typeof window.maplebirch): void {
  CompanyAvery(maplebirch);
  CompanyAscension(maplebirch);
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-company-registration-link'], passage: 'Town Hall Wait' },
    { widget: [-1, 'deadwood-reblooms-company-office-link'], passage: 'Office Lobby' },
    { widget: [-1, 'deadwood-reblooms-shareholder-lobby-link'], passage: 'Office Lobby' }
  );
  maplebirch.tool.addTo('Journal', 'deadwood-reblooms-company-journal');
  maplebirch.tool.patch.traits.add(
    {
      title: 'NPC Traits',
      name: () => maplebirch.t('deadwood-reblooms:finance:trait:partner:name'),
      colour: 'gold',
      has: () => !!V.Finance?.company && maplebirch.get('Finance')!.company.partner,
      text: () => maplebirch.t('deadwood-reblooms:finance:trait:partner:text')
    },
    {
      title: 'NPC Traits',
      name: () => maplebirch.t(`deadwood-reblooms:finance:trait:${maplebirch.get('Finance')!.company.shareholders.controller ? 'controller' : 'board'}:name`),
      colour: () => (maplebirch.get('Finance')!.company.shareholders.controller ? 'green' : 'teal'),
      has: () => !!V.Finance?.company && (maplebirch.get('Finance')!.company.shareholders.controller || maplebirch.get('Finance')!.company.shareholders.director),
      text: () => maplebirch.t(`deadwood-reblooms:finance:trait:${maplebirch.get('Finance')!.company.shareholders.controller ? 'controller' : 'board'}:text`)
    }
  );
  maplebirch.tool.inject({
    widgetPassage: {
      Characteristics: [
        {
          src: '<<pcGender>>',
          applyafter: '<<deadwood-reblooms-company-identity>>',
          expected: 1
        }
      ]
    }
  });
}
