export default function (maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-whitney-pier-link', passage: 'Docks' },
    { widget: 'deadwood-reblooms-whitney-flats-link', passage: 'Whitney Home Knock' },
    { widget: 'deadwood-reblooms-whitney-breakfast', passage: 'Whitney Home Dawn Breakfast' },
    { widget: 'deadwood-reblooms-whitney-school-link', passage: 'School Rear Courtyard' }
  );
  // 原版开锁选项按巧手显示，最后一个链接始终是返回牢房。
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-whitney-cell-link'], passage: 'Underground Cell Lock' });

  maplebirch.tool.wrap(
    'whitneyOptions',
    function (next) {
      new maplebirch.SugarCube.Wikifier(this.output, "<<deadwood-reblooms-phone-exchange 'Whitney'>>");
      return next();
    },
    'storyinit'
  );

  maplebirch.tool.inject({
    locationPassage: {
      'School Front Courtyard': [{ src: '<<schoolicon "courtyard">>', applybefore: '<<deadwood-reblooms-whitney-aftercare-link>>\n\t\t\t', expected: 1 }]
    },
    widgetPassage: {
      // 学校、早餐和朋友来访由原版先处理，自由行动分支才显示模组的相处选项。
      'Widgets Whitney': [{ srcmatch: /<<whitneyOptionsLeave>>(?=\s*<<\/if>>)/, applybefore: '<<deadwood-reblooms-whitney-links>>\n\t\t\t', expected: 1 }],
      'Widgets Underground': [
        // 原版只看恋爱标记。惠特尼仍被关着时，PC 独自逃脱不应触发她在学校迎接 PC。
        {
          srcmatch: /<<if \$whitneyromance is 1(?=(?: and [^>]+)?>>)/,
          applyafter: ' and C.npc.Whitney.state isnot "dungeon"',
          expected: 1
        }
      ]
    }
  });
}
