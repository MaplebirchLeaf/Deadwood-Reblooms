export default function (maplebirch: typeof window.maplebirch) {
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-willpower-unlock', passage: 'Lake Ruin Prison' });

  const { willpower } = maplebirch.get('Breakthroughs')!;
  maplebirch.tool.macro.wrap(
    'willpowerpain',
    next => {
      willpower.absorbPain(Math.min(V.pain, 200));
      if (!V.Breakthroughs.willpower.pain_shield.remaining) return next();
      delete V.willpowerpain;
    },
    ':storyinit'
  );

  const passages = [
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
    'Pound Work',
    'English Exam',
    'History Exam',
    'Maths Exam',
    'Science Exam',
    'Moor Phallus Plant Masturbation',
    'School Lesson Slime',
    'School Lesson 2 Slime',
    'Sea Slime Dolphins Defy',
    'SleepSlimeEventDefy',
    'Street Bind Slime Defy',
    'Street Car Slime Defy',
    'Street Exhibitionism Fame Flaunt Slime Defy',
    'Street Footbridge Defy',
    'Street Slime Defy',
    'Street Slime Extreme Defy',
    'Tentacle Plains Ear Slime Defy',
    'Trash Slime Defy'
  ] as const;

  // 只跳过原版的腐化对抗检定，保留玩家主动服从、冷却和时间消耗。
  const resist = {
    srcmatch: /\$earSlime\.corruption(?: \+ \$earSlime\.growth)? gte? \(currentSkillValue\('willpower'\)/g,
    applybefore: '!$Breakthroughs.traits.willpower and ',
    expected: 1
  };
  maplebirch.tool.inject({
    locationPassage: Object.fromEntries(passages.map(passage => [passage, [resist]])),
    widgetPassage: {
      'Widgets Effects Man': [{ ...resist, expected: 4 }],
      'Widgets Masturbation': [resist],
      'Widgets Street': [
        {
          src: "$earSlime.defyCooldown or $earSlime.corruption lt (currentSkillValue('willpower')",
          applybefore: '$Breakthroughs.traits.willpower or ',
          expected: 1
        }
      ]
    }
  });
}
