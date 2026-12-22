export default function Donations(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [-1, 'deadwood-reblooms-temple-donation-links'], passage: 'Temple Jordan' },
    { widget: [-1, 'deadwood-reblooms-finance-donations-link'], passage: 'Town Hall Wait' },
    { widget: [-1, 'deadwood-reblooms-hospital-donation-link'], passage: 'Hospital Foyer' }
  );
  maplebirch.tool.addTo('BeforeLinkZone', { passage: 'Bath Finish', widget: 'deadwood-reblooms-orphanage-towels' }, { passage: 'Hospital Bed', widget: 'deadwood-reblooms-hospital-monitor' });
  // 只在原版优先剧情结束后的普通分支抽取。原版地点负责 effects 和返回时的菜单。
  const encounter = (name: string) => `<<elseif maplebirch.get('Finance').donations.canEncounter and random(1, 3) is 1>><<deadwood-reblooms-${name}>>`;
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Home Events': [{ src: '<<elseif $rng gte 71>>', applybefore: encounter('orphanage-towels'), expected: 1 }]
    },
    locationPassage: {
      'Soup Kitchen Work': [{ src: '<<addinlineevent "kitchen_argument" 1>>', applybefore: '<<deadwood-reblooms-temple-kitchen-pool>>', expected: 1 }],
      'Hospital Foyer': [{ src: '<<passouthospital>>', applyafter: encounter('hospital-monitor'), expected: 1 }],
      "Head's Office": [{ srcmatch: /<br>(?=\s*<<getouticon>>[^\n]*\$daily\.leighton\.pcWastedTime to true>>)/, applybefore: '<<deadwood-reblooms-school-donation-office>>', expected: 1 }],
      Hallways: [
        // 放学后有留堂时，普通学生看不到办公室入口。
        { srcmatch: /<<schoolicon "headdesk">>(?=<<link \[\[[^|\n]+\|School Detention\]\]>>)/, applybefore: '<<deadwood-reblooms-school-donation-review-link>>', expected: 1 }
      ],
      'Science Lesson': [{ srcmatch: /<<else>>\s*<<if Time\.minute lt 5>>/, applybefore: encounter('school-donation-classroom'), expected: 1 }],
      'School Library': [{ srcmatch: /<<else>>\s*<<if \$arousal gte \$arousalmax>>/, applybefore: encounter('school-donation-slide'), expected: 1 }],
      'Library Study': [{ src: '<<if dangerEvent() and Time.schoolDay', applybefore: '<<deadwood-reblooms-school-donation-practice>>', expected: 1 }]
    }
  });
}
