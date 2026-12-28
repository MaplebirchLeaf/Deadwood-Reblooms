import Halloween from './Sydney/Halloween';
import SydneyChastity from './Sydney/SydneyChastity';
import SydneyConfession from './Sydney/SydneyConfession';
import SydneyScience from './Sydney/SydneyScience';
import SirrisEstate from './Sydney/SirrisEstate';

export default function (maplebirch: typeof window.maplebirch): void {
  Halloween(maplebirch);
  SydneyChastity(maplebirch);
  SydneyConfession(maplebirch);
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-sydney-dorm-links'], passage: 'Temple Quarters' },
    { widget: [1, 'deadwood-reblooms-sydney-garden-work-link'], passage: 'Temple Garden' },
    { widget: [-1, 'deadwood-reblooms-sydney-temple-links'], passage: 'Temple' }
  );
  maplebirch.tool.inject({
    locationPassage: {
      // 只记悉尼确实提过食堂的那一轮。原版紧接着就会清空 Sound。
      'Sydney Crawl Oral': [
        {
          src: '<<set $sydneyOral.Sound to 0>>',
          applybefore: `<<if _sydneyArousal is 'low' and $sydneyOral.Sound isnot 1 and _sydneyStatus.includes('corrupt')>><<run $sydneySeen.pushUnique('deadwood-reblooms:canteen')>><</if>>`,
          expected: 1
        }
      ],
      // 原版两个午餐入口共用这段。坐下后再问，吃饭仍走原版的随机事件。
      'Canteen Lunch Sydney': [
        { src: '<<if $phase2 is 1>>', applybefore: "<<if $passage is 'Canteen Lunch Sydney'>>", expected: 1 },
        {
          srcmatch: /<<if C\.npc\.Sydney\.love gte 10>>(?=\s*<<if !\$daily\.sydney\.writing)/,
          applybefore: '<<deadwood-reblooms-sydney-lunch>><<if _lunch_menu>><<exit>><</if>><</if>>',
          expected: 1
        }
      ]
    }
  });
  SydneyScience(maplebirch);
  SirrisEstate(maplebirch);
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-sydney-quarters-work-link', passage: 'Temple Quarters' },
    { widget: 'deadwood-reblooms-sydney-temple-shower-link', passage: 'Temple Cloister Showers' }
  );
}
