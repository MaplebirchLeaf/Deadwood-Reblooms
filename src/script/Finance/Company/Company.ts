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
