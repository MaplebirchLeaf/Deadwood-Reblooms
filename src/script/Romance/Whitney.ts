export default function (maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-whitney-aftercare-link', passage: 'School Front Courtyard' },
    { widget: 'deadwood-reblooms-whitney-pier-link', passage: 'Mer Pier' },
    { widget: 'deadwood-reblooms-whitney-school-link', passage: 'School Rear Courtyard' }
  );
  // 原版开锁选项按巧手显示，最后一个链接始终是返回牢房。
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-whitney-cell-link'], passage: 'Underground Cell Lock' });

  maplebirch.tool.macro.before('whitneyOptionsLeave', function () {
    if (['park', 'flats'].includes(V.location)) new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-whitney-links>>');
  });
  maplebirch.tool.inject({
    widgetPassage: {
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
