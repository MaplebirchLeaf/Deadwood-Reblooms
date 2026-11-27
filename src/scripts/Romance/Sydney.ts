import Halloween from './Sydney/Halloween';
import SydneyChastity from './Sydney/SydneyChastity';
import SydneyConfession from './Sydney/SydneyConfession';
import SydneyScience from './Sydney/SydneyScience';
import SirrisEstate from './Sydney/SirrisEstate';
import Work from './Sydney/Work';

export default function (maplebirch: typeof window.maplebirch): void {
  Halloween(maplebirch);
  SydneyChastity(maplebirch);
  SydneyConfession(maplebirch);
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-sydney-dorm-link'], passage: 'Temple Quarters' },
    { widget: [-1, 'deadwood-reblooms-sydney-dorm-sirris-link'], passage: 'Temple Quarters' }
  );
  SydneyScience(maplebirch);
  SirrisEstate(maplebirch);
  Work(maplebirch);
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-sydney-temple-shower-link', passage: 'Temple Cloister Showers' });
}
