import Combat from './Duties/Combat';

export default function Duties(core: typeof maplebirch): void {
  const { tool } = core;
  const { duties } = core.get('Temple')!;

  Combat(core);
  tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-temple-duty-link'], passage: 'Temple Jordan' }, { widget: [-1, 'deadwood-reblooms-temple-ritual-lake-link'], passage: 'Lake Shore' });

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-temple-duty-pay', passage: ['Temple Quarters Clean', 'Soup Kitchen Work', 'Deadwood Reblooms Robin Temple Cleaning', 'Deadwood Reblooms Sydney Quarters Work'] },
    { widget: 'deadwood-reblooms-temple-duty-quarters', passage: 'Temple Quarters' },
    { widget: 'deadwood-reblooms-temple-case-docks-link', passage: 'Docks' },
    // widget 要求原版 Chat 菜单或宅邸内有空闲的凯拉尔，礼物和离场分支不接入。
    { widget: 'deadwood-reblooms-temple-manor-link', passage: ['Manor Kylar', 'Deadwood Reblooms Property Home', 'Deadwood Reblooms Property Bedroom'] }
  );

  // 原版帮工整行参与汉化。只认实际做满一小时、紧接着进入对应结果页的那次劳动。
  core.dynamic.Time.add('onAfter', 'deadwood-reblooms-temple-shift', {
    cond: ({ passed }) => passed === 3600 && (V.passage === 'Temple Quarters' || V.passage === 'Soup Kitchen') && V.Temple?.duties.enrolled && V.Temple.duties.duty_day !== Time.days,
    action: ({ prevDate }) => {
      const kitchen = V.passage === 'Soup Kitchen';
      const start = prevDate!.hour * 60 + prevDate!.minute;
      if (kitchen ? !duties.kitchen || start < 18 * 60 || start > 20 * 60 : start >= 18 * 60) return;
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

  tool.macro.wrap('sydneyMass', function (next) {
    if (V.sydney?.rank !== 'priest') return next();
    new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-sydney-priest-mass>>');
  });
  tool.macro.before('temple_scriptorium_leave_options', function () {
    if (core.passage.title === 'Temple Scriptorium') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-temple-archive-reading "scriptorium">>');
  });
  tool.macro.before('projectoptions', function () {
    if (core.passage.title === 'School Library' && V.sydneySeen?.includes('library')) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-temple-field-invite "Sydney" "library">>');
  });

  tool.inject({
    locationPassage: {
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
      // 衣着异常和正常进入宿舍时走不同分支，床铺入口与外层分组都要认司祭。
      'Temple Quarters': [{ srcmatchgroup: /\$temple_rank is "monk"/g, to: '($temple_rank is "monk" or $temple_rank is "priest")', expected: 3 }],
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
      'Temple Prayer Entrance': [{ src: '<<if $historytrait gte 3>>', applybefore: '<<deadwood-reblooms-temple-priest-prayer>>', expected: 1 }],
      "Robin's Room Entrance": [
        {
          // 对话后的局部替换也会调用 robinroom，外勤入口只接普通房间菜单。
          srcmatch: /<<else>>\s*<<set _uniqueoptions to false>>\s*<<robinroom>>/,
          applyafter: '\n<<deadwood-reblooms-temple-field-invite "Robin" "orphanage">>',
          expected: 1
        }
      ]
    }
  });
}
