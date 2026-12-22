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
  const title = 'Transformation Traits';
  maplebirch.tool.inject({
    widgetPassage: {
      Traits: [
        {
          srcmatch: /has: (?=[^\r\n]*\$(?:transformationParts|wolfgirl|cat|cow|harpy|fox|heterochromia|fallenangel|angel|demon)\b)/g,
          applybefore: '"_deadwood_reblooms_transformation": true, ',
          expected: 21
        },
        {
          srcmatch: /has: \$(?:wolfgirl|cat|cow|harpy|fox|demon) gte 6,/g,
          applybefore: '"_deadwood_reblooms_form": true, ',
          expected: 6
        },
        {
          src: '<<run maplebirch.tool.patch.traits.inject(_traitLists)>>',
          applybefore: `<<deadwood-reblooms-transformation-traits "${title}">>\n\t`,
          expected: 1
        },
        {
          srcmatch: /(has: \$demon gte 6,\s*text: )[^\r\n]+/,
          to: `$1maplebirch.t("${prefix}:demon:text") + ($Breakthroughs.trinity.unlocked ? "" : maplebirch.t("${prefix}:demon:warning", true)),`,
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
      text: () => t('angel:text') + (V.Breakthroughs.trinity.unlocked ? '' : maplebirch.t(`${prefix}:angel:warning`, true))
    },
    { ...translated('fallenAngel', 'black', () => V.fallenangel >= 4), replace: /^(?:Fallen Angel|堕天使)$/ },
    { ...translated('ironWill', 'silver', () => V.fallenangel >= 4), replace: /^(?:Iron Will|钢铁意志)$/ }
  );
  add(
    'Special Traits',
    translated(
      'trinity',
      () => `deadwood-reblooms-trinity${V.options.textAnimsAll ? ' deadwood-reblooms-trinity-animated' : ''}`,
      () => V.Breakthroughs.trinity.unlocked
    ),
    translated('sadomasochist', 'def', () => breakthroughs.sadomasochist),
    ...breakthroughs.attributes.map(id => translated(id, breakthroughs.progress[id].colour, () => V.Breakthroughs.traits[id])),
    translated('incorrigible', 'silver', () => V.Breakthroughs.traits.incorrigible)
  );
}
