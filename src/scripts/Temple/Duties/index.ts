import Combat from './Combat';

export default function TempleDuties(core: typeof maplebirch): void {
  const { tool } = core;

  Combat(core);

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-temple-duty-link', passage: 'Temple' },
    { widget: 'deadwood-reblooms-temple-duty-quarters', passage: 'Temple Quarters' },
    { widget: 'deadwood-reblooms-temple-case-docks-link', passage: 'Docks' },
    // widget 要求原版 Chat 菜单，礼物和离场分支不接入。
    { widget: 'deadwood-reblooms-temple-manor-link', passage: 'Manor Kylar' }
  );

  tool.inject({
    locationPassage: {
      'Lake Shore': [{ src: '<<foresticon>>', applybefore: '<<deadwood-reblooms-temple-ritual-lake-link>>', expected: 1 }],
      'Temple Cloister': [{ src: '<<templeicon "scriptorium">>', applybefore: '<<deadwood-reblooms-temple-confessor-link>>\n', expected: 1 }],
      'Temple Confess Approach': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-temple-confessor-link>>\n', expected: 1 }],
      'Temple Quarters': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-temple-field-quarters>>\n', expected: 1 }],
      'School Library': [{ src: '<<projectoptions>>', applybefore: '<<if $sydneySeen?.includes("library")>><<deadwood-reblooms-temple-field-invite "Sydney" "library">><</if>>\n', expected: 1 }],
      "Robin's Room Entrance": [
        {
          // DoLX 也在对话后的局部替换中调用 robinroom，外勤入口只接普通房间菜单。
          srcmatch: /<<else>>\s*<<set _uniqueoptions to false>>\s*<<robinroom>>/,
          applyafter: '\n<<deadwood-reblooms-temple-field-invite "Robin" "orphanage">>',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      // 普通店内菜单已通过原版日程与强制剧情判断，再添加咨询入口。
      'Gwylan Widgets': [{ src: '<<gwylanOptionsClothing>>', applyafter: '<<deadwood-reblooms-temple-case-gwylan-link>>', expected: 1 }]
    }
  });
}
