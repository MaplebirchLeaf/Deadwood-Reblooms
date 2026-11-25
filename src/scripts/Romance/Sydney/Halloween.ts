export default function (maplebirch: typeof window.maplebirch) {
  // 万圣夜的来访只插入神殿常规菜单。原版事件先判断，礼拜和试炼照常进入各自分支。
  maplebirch.tool.inject({
    locationPassage: {
      Temple: [
        {
          src: '<<if _sydney_location is "late" and Time.schoolDay>>',
          to: '<<if maplebirch.get("Romance")?.sydney.canVisitHalloween>>\n\t\t\t<<deadwood-reblooms-sydney-halloween-link>>\n\t\t<<elseif _sydney_location is "late" and Time.schoolDay>>',
          expected: 1
        }
      ]
    }
  });

  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-halloween-robin-guide', passage: ['Robin Trick Hug', 'Robin Trick Talk', 'Robin Trick Kiss Finish'] },
    { widget: 'deadwood-reblooms-halloween-kylar-guide', passage: ['Whitney Trick 7', 'Whitney Trick Sex Finish'] },
    {
      widget: 'deadwood-reblooms-halloween-kylar-visit',
      passage: [
        'Kylar Halloween Town',
        'Kylar Halloween Sex Finish',
        'Kylar Halloween Alone',
        'Kylar Halloween Thank',
        'Kylar Halloween Whitney Kiss',
        'Kylar Halloween Whitney Apologise',
        'Kylar Halloween Whitney Silent',
        'Kylar Halloween Skulduggery Pull'
      ]
    },
    { widget: 'deadwood-reblooms-halloween-kylar-accompany', passage: 'Kylar Halloween Accompany' }
  );
}
