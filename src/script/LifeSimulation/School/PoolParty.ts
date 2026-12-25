export default function PoolParty(maplebirch: typeof window.maplebirch): void {
  const invite = '<<deadwood-reblooms-pool-party-invite>>';
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-pool-party-invite', passage: "Robin's Room Entrance" });
  maplebirch.tool.inject({
    locationPassage: {
      // 仅在原版允许交谈的泳池菜单追加同行者，不打断环顾、交谈和散场。
      'School Pool': [
        {
          srcmatch: /\|School Night Pool Party Socialise\]\]>><<\/link>>\s*<br><br>/,
          applyafter: '<<deadwood-reblooms-pool-party-company>>',
          expected: 1
        }
      ],
      'History Classroom': [{ srcmatch: /<<getouticon>>(?=<<link \[\[[^\]\n]+\|Hallways]]>><<\/link>>)/, applybefore: invite, expected: 1 }],
      Canteen: [{ src: '<<if $daily.school.lunchEaten isnot 1', applybefore: invite, expected: 1 }],
      'School Library': [{ src: '<<projectoptions>>', applybefore: invite, expected: 1 }],
      'School Front Courtyard': [{ srcmatch: /<<oxfordicon>>(?=<<link \[\[[^\]\n]+\|School Leave Whitney]])/, applybefore: invite, expected: 1 }],
      'School Rear Courtyard': [{ src: '<<schoolicon "courtyard">>', applybefore: invite, expected: 1 }],
      Temple: [{ srcmatch: /<<templeicon "pew">>(?=<<link \[\[[^\]\n]+\|Temple Sydney]])/, applybefore: invite, expected: 1 }]
    }
  });
}
