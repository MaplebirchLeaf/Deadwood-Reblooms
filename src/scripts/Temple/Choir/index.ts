export default function TempleChoir(core: typeof maplebirch): void {
  const { tool } = core;
  const { macro } = tool;
  macro.create('deadwood-reblooms-singing-gain', () => macro.statChange(lanSwitch('Singing', '歌唱'), 1, 'green'));

  tool.addTo('SkillsBonusDisplay', 'deadwood-reblooms-temple-choir-skill-bonus');
  tool.addTo('SkillsBox', 'deadwood-reblooms-temple-choir-skill-box');
  core.on(':passagestart', () => {
    const performance = V.Temple?.choir?.performance;
    if (!core.get('Temple')!.choir || !performance || performance.done || V.replayScene || V.statFreeze || V.frozenValues) return;
    if (performance.source !== core.passage.title) performance.done = true;
  });
  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-temple-choir-hall-link', passage: 'Temple' },
    { widget: 'deadwood-reblooms-temple-choir-mass-familiarity', passage: 'Temple Mass' },
    { widget: 'deadwood-reblooms-temple-choir-field-practice', passage: 'Bird Tower Sing' },
    { widget: 'deadwood-reblooms-temple-choir-pub-entry', passage: 'Pub Music' }
  );

  tool.inject({
    // 收益在玩家点击原版链接时结算，重绘结果页不会重复练唱。
    widgetPassage: {
      'Widgets Pirates': [
        { src: '<<englishdifficulty 1 1000>>', to: '<<deadwood-reblooms-temple-choir-shanty-check>>', expected: 1 },
        {
          srcmatchgroup: /(\|Pirate Scum Deck Shanty Join\]\]>>)([\s\S]*?<<\/link>>)/g,
          to: '$1<<deadwood-reblooms-singing-skill 6>>$2<<deadwood-reblooms-singing-gain>>',
          expected: 1
        },
        {
          srcmatchgroup: /(\|Pirate Scum Deck Shanty Lead\]\]>>)([\s\S]*?<<\/link>>)/g,
          to: '$1<<deadwood-reblooms-singing-skill 10>>$2<<deadwood-reblooms-singing-gain>>',
          expected: 1
        }
      ],
      'Widgets Bird': [
        {
          srcmatchgroup: /(\|Bird Tower Sing\]\]>>)([\s\S]*?<<\/link>>)/g,
          to: '$1<<deadwood-reblooms-singing-skill 8>>$2<<deadwood-reblooms-singing-gain>>',
          expected: 3
        }
      ]
    },
    locationPassage: {
      Temple: [
        {
          // 跟随原版实际选中的弥撒段落，入场后形态变化也不换场。
          srcmatchgroup: /(\|(Temple Mass(?: Angel| Fallen Angel| Demon)?)\]\]>>[^\n]*?<<\/link>>[^\n]*?\s*<br>)/g,
          to: '$1<<deadwood-reblooms-temple-choir-mass-link "$2">>',
          expected: 4
        }
      ],
      ...Object.fromEntries(
        ['Temple Mass', 'Temple Mass Angel', 'Temple Mass Fallen Angel', 'Temple Mass Demon'].map(passage => [
          passage,
          [{ src: '<<endevent>>', applybefore: '<<deadwood-reblooms-temple-choir-ledger>>', expected: 1 }]
        ])
      ),
      'Pub Music': [
        {
          srcmatchgroup: /(\|Pub Music Sing\]\]>>)([\s\S]*?<<\/link>>)/g,
          to: '$1<<deadwood-reblooms-singing-skill 10>>$2<<deadwood-reblooms-singing-gain>>',
          expected: 1
        }
      ],
      'Pub Music Sing': [{ src: '<<if $seabird_lullaby gte 2 and random(0,100) is 1>>', applybefore: "<<deadwood-reblooms-temple-choir-field-practice 'pub'>><br><br>", expected: 1 }],
      Park: [{ src: '<<set _kylarLocation to getKylarLocation()>>', applybefore: "<<deadwood-reblooms-temple-choir-performance-entry 'park'>>\n", expected: 1 }]
    }
  });
}
