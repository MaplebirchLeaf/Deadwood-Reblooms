import Combat from './Combat';

export default function TempleDuties(core: typeof maplebirch): void {
  const { tool } = core;

  Combat(core);
  tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-temple-duty-link'], passage: 'Temple Jordan' });

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-temple-duty-quarters', passage: 'Temple Quarters' },
    { widget: 'deadwood-reblooms-temple-case-docks-link', passage: 'Docks' },
    // widget 要求原版 Chat 菜单或宅邸内有空闲的凯拉尔，礼物和离场分支不接入。
    { widget: 'deadwood-reblooms-temple-manor-link', passage: ['Manor Kylar', 'Deadwood Reblooms Property Home', 'Deadwood Reblooms Property Bedroom'] }
  );

  // 原版帮工整行参与汉化。只认实际做满一小时、紧接着进入对应结果页的那次劳动。
  core.dynamic.regTimeEvent('onAfter', 'deadwood-reblooms-temple-shift', {
    cond: ({ passed }) => passed === 3600 && (V.passage === 'Temple Quarters' || V.passage === 'Soup Kitchen') && V.Temple?.duties.enrolled && V.Temple.duties.duty_day !== Time.days,
    action: ({ prevDate }) => {
      const kitchen = V.passage === 'Soup Kitchen';
      const start = prevDate!.hour * 60 + prevDate!.minute;
      if (kitchen ? V.soup_kitchen_known !== 1 || V.soup_kitchen_init !== 1 || start < 18 * 60 || start > 20 * 60 : start >= 18 * 60) return;
      core.once(':passageinit', ({ title }) => {
        const cleaned =
          title === 'Temple Quarters Clean' ||
          (title === 'Deadwood Reblooms Robin Temple Cleaning' && V.phase === 'deadwood-reblooms-robin-temple-cleaning') ||
          (title === 'Deadwood Reblooms Sydney Quarters Work' && V.phase === 'sydney-quarters-work');
        if (kitchen ? title !== 'Soup Kitchen Work' : !cleaned) return;
        core.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-temple-duty-shift>>');
      });
    }
  });
  const pay = '<<deadwood-reblooms-temple-duty-feedback>><<deadwood-reblooms-temple-duty-task-note>><</deadwood-reblooms-temple-duty-feedback>>';

  tool.inject({
    widgetPassage: {
      'Widgets Sydney': [
        {
          srcmatch: /(<<widget "sydneyMass">>\s*)<<if \$sydneySeen is undefined>>/,
          to: '$1<<if $sydney?.rank is "priest">><<deadwood-reblooms-sydney-priest-mass>><<elseif $sydneySeen is undefined>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      Temple: [
        {
          src: '<<switch $sydney_templeWork>>',
          applyafter: '\n\t\t\t\t<<case "confess">><<deadwood-reblooms-sydney-confession-notice>>',
          expected: 1
        }
      ],
      'Temple Confess Approach': [
        {
          src: '<<if $daily.confessed>>',
          applybefore:
            '<<if $sydney?.rank is "priest" and !$daily.confessed>><<sydneySchedule>><<if _sydney_location is "temple" and $sydney_templeWork is "confess">><<deadwood-reblooms-sydney-confession-notice>><br><br><</if>><</if>>\n',
          expected: 1
        }
      ],
      'Temple Confess Self': [
        {
          src: '<<if C.npc.Jordan.init is 1 and Time.dayState',
          to: '<<if _sydney_location is "temple" and $sydney_templeWork is "confess">><<set $attendant to "Sydney">><<npc Sydney>><<person1>>\n<<elseif C.npc.Jordan.init is 1 and Time.dayState',
          expected: 1
        }
      ],
      'Temple Confess Self Doubt': [
        {
          srcmatch: /(<<run \$sydneySeen\.pushUnique\("self-sabotage"\)>>)([\s\S]*?)(?=<<case "Confessor">>)/,
          to: '$1\n\t\t\t<<if $sydney_templeWork is "confess">><<deadwood-reblooms-sydney-confessor-doubt>><<else>>$2<</if>>\n\t\t',
          expected: 1
        }
      ],
      ...Object.fromEntries(
        ['Temple Mass', 'Temple Mass Angel', 'Temple Mass Fallen Angel', 'Temple Mass Demon'].map(passage => [
          passage,
          [
            {
              // 已认识的悉尼即使首次参加同一场弥撒，也照原版的圣餐段落收束。
              src: '<<if $sydneySeen is undefined or !$sydneySeen.includes("mass")>>',
              to: '<<if $sydney?.rank isnot "priest" and ($sydneySeen is undefined or !$sydneySeen.includes("mass"))>>',
              expected: 1
            }
          ]
        ])
      ),
      'Lake Shore': [{ src: '<<foresticon>>', applybefore: '<<deadwood-reblooms-temple-ritual-lake-link>>', expected: 1 }],
      'Temple Cloister': [
        {
          src: '<<templeicon "scriptorium">>',
          applybefore:
            '<<deadwood-reblooms-temple-confessor-link>><<deadwood-reblooms-temple-field-roster>><<deadwood-reblooms-temple-ordination-link>><<deadwood-reblooms-temple-priest-guard-link>>\n',
          expected: 1
        }
      ],
      'Temple Garden': [
        {
          src: '<<wolficon>>',
          applybefore: '<<deadwood-reblooms-temple-priest-guard-link>>\n\t',
          expected: 1
        }
      ],
      'Soup Kitchen': [{ src: '<<wolficon>>', applybefore: '<br>', expected: 1 }],
      'Soup Kitchen Work': [{ src: '<<pubfameComplete "river">>', applyafter: pay, expected: 1 }],
      'Temple Quarters Clean': [{ src: '<<effects>>', applyafter: pay, expected: 1 }],
      'Temple Scriptorium': [{ src: '<<temple_scriptorium_leave_options>>', applybefore: '<<deadwood-reblooms-temple-archive-reading "scriptorium">>', expected: 1 }],
      'Temple Prayer Entrance': [{ src: '<<if $historytrait gte 3>>', applybefore: '<<deadwood-reblooms-temple-priest-prayer>>', expected: 1 }],
      'School Library': [
        {
          src: '<<projectoptions>>',
          applybefore: '<<if $sydneySeen?.includes("library")>><<deadwood-reblooms-temple-field-invite "Sydney" "library">><</if>>\n',
          expected: 1
        }
      ],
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
