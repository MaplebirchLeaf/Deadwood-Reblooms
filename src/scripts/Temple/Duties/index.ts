import Combat from './Combat';

export default function TempleDuties(core: typeof maplebirch): void {
  const { tool } = core;

  Combat(core);

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-temple-duty-quarters', passage: 'Temple Quarters' },
    { widget: 'deadwood-reblooms-temple-case-docks-link', passage: 'Docks' },
    // widget 要求原版 Chat 菜单或宅邸内有空闲的凯拉尔，礼物和离场分支不接入。
    { widget: 'deadwood-reblooms-temple-manor-link', passage: ['Manor Kylar', 'Deadwood Reblooms Property Home', 'Deadwood Reblooms Property Bedroom'] }
  );

  tool.inject({
    locationPassage: {
      'Lake Shore': [{ src: '<<foresticon>>', applybefore: '<<deadwood-reblooms-temple-ritual-lake-link>>', expected: 1 }],
      'Temple Cloister': [
        {
          src: '<<templeicon "scriptorium">>',
          applybefore: '<<deadwood-reblooms-temple-confessor-link>><<deadwood-reblooms-temple-field-roster>><<deadwood-reblooms-temple-ordination-link>>\n',
          expected: 1
        }
      ],
      'Temple Jordan': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-temple-duty-link>>', expected: 1 }],
      'Soup Kitchen': [
        { src: '<<kitchenicon "pot-clean">>', applybefore: '<<deadwood-reblooms-temple-duty-shift "accounts">>', expected: 1 },
        // 最后一班可在打烊时点完碗，先显示交接结果再走原版逐客分支。
        {
          src: '<<elseif Time.hour gte 21>>',
          applyafter: '<<deadwood-reblooms-temple-duty-feedback>><<deadwood-reblooms-temple-duty-task-note>><</deadwood-reblooms-temple-duty-feedback>>',
          expected: 1
        }
      ],
      'Temple Scriptorium': [{ src: '<<temple_scriptorium_leave_options>>', applybefore: '<<deadwood-reblooms-temple-archive-reading "scriptorium">>', expected: 1 }],
      'Temple Prayer Entrance': [{ src: '<<if $historytrait gte 3>>', applybefore: '<<deadwood-reblooms-temple-priest-prayer>>', expected: 1 }],
      'Temple Quarters': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-temple-duty-shift "blankets">>\n', expected: 1 }],
      'School Library': [{ src: '<<projectoptions>>', applybefore: '<<if $sydneySeen?.includes("library")>><<deadwood-reblooms-temple-field-invite "Sydney" "library">><</if>>\n', expected: 1 }],
      "Robin's Room Entrance": [
        {
          // DoLX 也在对话后的局部替换中调用 robinroom，外勤入口只接普通房间菜单。
          srcmatch: /<<else>>\s*<<set _uniqueoptions to false>>\s*<<robinroom>>/,
          applyafter: '\n<<deadwood-reblooms-temple-field-invite "Robin" "orphanage">>',
          expected: 1
        }
      ]
    }
  });
}
