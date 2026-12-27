export default function Reactions(core: typeof maplebirch): void {
  const { tool } = core;

  // 跟着原版动作走。巨鹰外出、罗宾拒绝拥抱或艾弗里没牵到手时，没有相应的反应。
  for (const [macro, passage, reaction] of [
    ['bird_greeting', 'Bird Tower Perch', 'perch-reaction'],
    ['robinhug', 'Robin Hug', 'undead-reaction "Robin"'],
    ['sydneyOptions', 'Temple Sydney', 'undead-reaction "Sydney"'],
    ['gwylanGreeting', 'Gwylan Talk Shop', 'undead-reaction "Gwylan"'],
    ['farm_relax_chat', 'Farm Rest', 'undead-reaction "Alex"'],
    ['nightmareCheck', 'Wolf Cave Bed', 'undead-reaction "Black Wolf"']
  ]) {
    tool.macro.before(macro, function () {
      if (V.passage === passage) new core.SugarCube.Wikifier(this.output, `<<deadwood-reblooms-${reaction}>>`);
    });
  }

  tool.macro.before(
    'addinlineevent',
    function () {
      const [event] = this.args;
      if (event === 'safeforest_easytrail') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-raven-events>>');
      else if (event === 'pirate_scum_deck_1') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-pirate-raid-pool>>');
      else if (event === 'gwylan_watch_sea_whale') this.payload[0].contents += '<<deadwood-reblooms-whale-reaction "gwylan_song">>';
    },
    ':storyinit'
  );
  // 面具谈话读档时，原版的“无人”分支没有格威岚。
  tool.macro.before('gwylanOptions', function () {
    if (V.passage === 'Gwylan Talk Clothes Mask' && V.awarelevel >= 3 && !T.saveLoaded) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-whale-reaction "gwylan_erased">>');
  });
  tool.macro.after('holdHands', function () {
    if (V.passage === 'Avery Date 2' && this.args[0] === 'Avery') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-undead-reaction "Avery">>');
  });
  tool.macro.after('stalk_run', function () {
    if (isTransformationPartEnabled('traits', 'hooves')) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-horse-reaction "run">>');
  });

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-horse-reaction "stable"', passage: 'Farm Horses In Alex' },
    { widget: 'deadwood-reblooms-horse-reaction "herd"', passage: ['Livestock Field Horse', 'Livestock Barn Horse'] },
    { widget: 'deadwood-reblooms-horse-reaction "splinter"', passage: ['Livestock Field Horse Brush', 'Livestock Barn Horse Brush'] },
    { widget: 'deadwood-reblooms-horse-reaction "bridle"', passage: 'Livestock Field Bridle Nuzzle' },
    { widget: 'deadwood-reblooms-whale-reaction "dive"', passage: 'Rocks Dive' },
    { widget: 'deadwood-reblooms-undead-reaction "Harper"', passage: ['Hospital Bed', 'Hospital Bed Sydney', 'School Infirmary Asylum'] },
    { widget: 'deadwood-reblooms-undead-reaction "Jordan"', passage: 'Temple Jordan' },
    { widget: 'deadwood-reblooms-undead-reaction "Kylar"', passage: 'Kylar Orphanage Cuddle' },
    { widget: 'deadwood-reblooms-undead-reaction "Whitney"', passage: 'Whitney Home Intro 3 Bedroom Sit' },
    { widget: 'deadwood-reblooms-undead-reaction "Eden"', passage: 'Eden Cuddle' }
  );

  // 只有第一轮分配坐骑前适合让雷米搭话。到链接区时，骑术课的随机事件已经开始了。
  tool.inject({
    locationPassage: {
      'Riding School Lesson': [{ src: '<<if monsterCanAppearForType("horse")>>', applybefore: '<<deadwood-reblooms-horse-reaction "lesson">>', expected: 1 }]
    }
  });
}
