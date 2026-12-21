export default function (maplebirch: typeof window.maplebirch) {
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-willpower-unlock', passage: 'Lake Ruin Prison' });

  const SLIME_DEFY_PASSAGES = [
    'Asylum Mundane Slime Defy',
    'Asylum Patient Slime Defy',
    'Farm Slime Strip Defy',
    'Forest Pitcher Slime Defy',
    'Forest Slime Pair Defy',
    'Forest Slime Wolf Defy',
    'Hallways Slime Breasts Defy',
    'Hallways Slime Strip Defy',
    'Lake Stroll Slime Defy',
    'Livestock Slime Field Grass Defy',
    'Livestock Slime Field Grass Extreme Defy',
    'Meadow Relax Slime Defy',
    'Ocean Breeze Slime Defy',
    'Pound Food Event Slime Defy',
    'School Lesson Slime',
    'School Lesson 2 Slime',
    'Sea Slime Dolphins Defy',
    'SleepSlimeEventDefy',
    'Street Bind Slime Defy',
    'Street Car Slime Defy',
    'Street Exhibitionism Fame Flaunt Slime Defy',
    'Street Slime Defy',
    'Street Slime Extreme Defy',
    'Tentacle Plains Ear Slime Defy',
    'Trash Slime Defy'
  ] as const;

  const slimeDefyInjections = Object.fromEntries(
    SLIME_DEFY_PASSAGES.map(passage => [
      passage,
      [
        // 仅跳过这次腐化检定，保留原版冷却和后续分支。
        {
          srcmatch: /\$earSlime\.corruption(?: \+ \$earSlime\.growth)? gte \(currentSkillValue\('willpower'\)/,
          applybefore: '!$Breakthroughs.traits.willpower and ',
          expected: 1
        }
      ]
    ])
  );

  // 扩展意志上限、疼痛承伤与耳液抵抗，保留原版结算。
  maplebirch.tool.inject({
    locationPassage: slimeDefyInjections,
    widgetPassage: {
      Widgets: [
        // 承伤层耗尽后继续执行原版意志检定、文本与失能结算。
        {
          src: '$pain gte 100 and $willpowerpain is undefined',
          applybefore: 'maplebirch.get("Breakthroughs").willpower.checkPain($pain) and ',
          expected: 1
        }
      ]
    }
  });
}
