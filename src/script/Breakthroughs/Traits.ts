import traits from '../DeadwoodReblooms/Traits';

export default function Traits(maplebirch: typeof window.maplebirch): void {
  const trait = traits(maplebirch, 'breakthroughs', 'Special Traits');
  const breakthroughs = maplebirch.get('Breakthroughs')!;
  const { trinity } = breakthroughs;
  const title = 'Transformation Traits';
  maplebirch.tool.inject({
    widgetPassage: {
      Traits: [
        // 原版纯洁增益、减益说明各自推算一次每日净变化。
        { srcmatchgroup: /dailyPurity -= 10;/g, applybefore: 'if (!maplebirch.get("Breakthroughs").trinity.active) ', expected: 2 },
        // 只给原版的转化条目做标记。六种完整形态另记种类，以便沿用原版动态名称。
        {
          srcmatchgroup: /has: (?=\$(wolfgirl|cat|cow|harpy|fox|demon) gte 6,|[^\r\n]*\$(?:transformationParts|cow|harpy|heterochromia|fallenangel|angel)\b)/g,
          to: 'deadwood_reblooms_form: "$1", $&',
          expected: 21
        },
        {
          src: '<<run maplebirch.tool.patch.traits.inject(_traitLists)>>',
          applybefore: `<<deadwood-reblooms-transformation-traits "${title}">>\n\t`,
          expected: 1
        }
      ]
    }
  });

  maplebirch.tool.patch.traits.add(
    { ...trait('angel', 'gold', () => V.angel >= 6, title), replace: /^(?:Angel|天使)$/ },
    { ...trait('fallenAngel', 'black', () => V.fallenangel >= 4, title), replace: /^(?:Fallen Angel|堕天使)$/ },
    { ...trait('ironWill', 'silver', () => V.fallenangel >= 4, title), replace: /^(?:Iron Will|钢铁意志)$/ },
    trait(
      'trinity',
      () => `deadwood-reblooms-trinity${V.options.textAnimsAll ? ' deadwood-reblooms-trinity-animated' : ''}`,
      () => trinity.active
    ),
    trait('sadomasochist', 'def', () => breakthroughs.sadomasochist),
    ...breakthroughs.attributes.map(id => trait(id, breakthroughs.progress[id].colour, () => V.Breakthroughs.traits[id])),
    trait('incorrigible', 'silver', () => V.Breakthroughs.traits.incorrigible)
  );
}
