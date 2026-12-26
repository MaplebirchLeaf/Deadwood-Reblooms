import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
type Trait = Omit<Parameters<MaplebirchCore['tool']['patch']['traits']['add']>[number], 'title'>;

export default function Traits(maplebirch: MaplebirchCore): void {
  const add = (title: string, ...traits: Trait[]) => maplebirch.tool.patch.traits.add(...traits.map(trait => ({ ...trait, title })));
  const prefix = 'deadwood-reblooms:Breakthroughs:traits';
  const t = (key: string) => maplebirch.t(`${prefix}:${key}`);
  const translated = (key: string, colour: Trait['colour'], has: Trait['has']): Trait => ({
    name: () => t(`${key}:name`),
    colour,
    has,
    text: () => t(`${key}:text`)
  });
  const breakthroughs = maplebirch.get('Breakthroughs')!;
  const { trinity } = breakthroughs;
  const warning = (form: string) => (trinity.active ? '' : maplebirch.t(`${prefix}:${form}:warning`, true));
  const title = 'Transformation Traits';
  maplebirch.tool.inject({
    widgetPassage: {
      Traits: [
        // 原版纯洁增益、减益说明各自推算一次每日净变化。
        { srcmatchgroup: /dailyPurity -= 10;/g, applybefore: 'if (!maplebirch.get("Breakthroughs").trinity.active) ', expected: 2 },
        {
          srcmatch: /has: (?=[^\r\n]*\$(?:transformationParts|wolfgirl|cat|cow|harpy|fox|heterochromia|fallenangel|angel|demon)\b)/g,
          applybefore: 'transformation: true, ',
          expected: 21
        },
        {
          srcmatch: /has: \$(?:wolfgirl|cat|cow|harpy|fox|demon) gte 6,/g,
          applybefore: 'form: true, ',
          expected: 6
        },
        {
          src: '<<run maplebirch.tool.patch.traits.inject(_traitLists)>>',
          applybefore: `<<deadwood-reblooms-transformation-traits "${title}">>\n\t`,
          expected: 1
        },
        {
          srcmatch: /(has: \$demon gte 6,\s*text: )[^\r\n]+/,
          to: `$1maplebirch.t("${prefix}:demon:text") + (maplebirch.get("Breakthroughs").trinity.active ? "" : maplebirch.t("${prefix}:demon:warning", true)),`,
          expected: 1
        }
      ]
    }
  });

  add(
    title,
    {
      ...translated('angel', 'gold', () => V.angel >= 6),
      replace: /^(?:Angel|天使)$/,
      text: () => t('angel:text') + warning('angel')
    },
    {
      ...translated('fallenAngel', 'black', () => V.fallenangel >= 4),
      replace: /^(?:Fallen Angel|堕天使)$/,
      text: () => t('fallenAngel:text') + warning('fallenAngel')
    },
    { ...translated('ironWill', 'silver', () => V.fallenangel >= 4), replace: /^(?:Iron Will|钢铁意志)$/ }
  );
  add(
    'Special Traits',
    translated(
      'trinity',
      () => `deadwood-reblooms-trinity${V.options.textAnimsAll ? ' deadwood-reblooms-trinity-animated' : ''}`,
      () => trinity.active
    ),
    translated('sadomasochist', 'def', () => breakthroughs.sadomasochist),
    ...breakthroughs.attributes.map(id => translated(id, breakthroughs.progress[id].colour, () => V.Breakthroughs.traits[id])),
    translated('incorrigible', 'silver', () => V.Breakthroughs.traits.incorrigible)
  );
}
