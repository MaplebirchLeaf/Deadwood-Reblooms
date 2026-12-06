export default function (maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-whitney-pier-link', passage: 'Docks' },
    { widget: 'deadwood-reblooms-whitney-flats-link', passage: 'Whitney Home Knock' },
    { widget: 'deadwood-reblooms-whitney-school-link', passage: 'School Rear Courtyard' }
  );
  // 原版开锁选项按巧手显示，最后一个链接始终是返回牢房。
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-whitney-cell-link'], passage: 'Underground Cell Lock' });

  maplebirch.tool.wrap(
    'whitneyOptions',
    function (next) {
      const music = maplebirch.passage.title === 'Whitney Chat' && V.location === 'flats' ? '<<deadwood-reblooms-whitney-music-link>>' : '';
      new maplebirch.SugarCube.Wikifier(this.output, music + '<<deadwood-reblooms-whitney-soundcheck>>');
      return next();
    },
    'storyinit'
  );

  maplebirch.tool.inject({
    locationPassage: {
      'School Front Courtyard': [{ src: '<<schoolicon "courtyard">>', applybefore: '<<deadwood-reblooms-whitney-aftercare-link>>\n\t\t\t', expected: 1 }]
    },
    widgetPassage: {
      'Widgets Whitney': [
        { src: '<<if $daily.whitney.ask is undefined', applybefore: '<<deadwood-reblooms-whitney-park-link>>\n\t\t\t', expected: 1 },
        {
          srcmatch: /<<addinlineevent "whitney_hang_5">>[\s\S]*?(?=<<if\b|<<\/addinlineevent>>)/,
          applyafter: '<<deadwood-reblooms-whitney-riff>>\n\t\t',
          expected: 1
        }
      ],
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
