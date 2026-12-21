import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
type Trait = Omit<Parameters<MaplebirchCore['tool']['patch']['traits']['add']>[number], 'title'>;

export default function Traits(maplebirch: MaplebirchCore): void {
  const add = (title: string, ...traits: Trait[]) => maplebirch.tool.patch.traits.add(...traits.map(trait => ({ ...trait, title })));
  const t = (key: string) => maplebirch.t(`deadwood-reblooms:${key}`);
  const translated = (key: string, colour: Trait['colour'], has: Trait['has']): Trait => ({
    name: () => t(`${key}:name`),
    colour,
    has,
    text: () => t(`${key}:text`)
  });
  const breakthroughs = maplebirch.get('Breakthroughs')!;
  const prefix = 'Breakthroughs:traits';
  const title = 'Transformation Traits';
  maplebirch.tool.inject({
    widgetPassage: {
      Traits: [
        {
          srcmatch: /has: (?=[^\r\n]*\$(?:transformationParts|wolfgirl|cat|cow|harpy|fox|heterochromia|fallenangel|angel|demon)\b)/g,
          applybefore: 'deadwoodTransformation: true, ',
          expected: 21
        },
        {
          srcmatch: /has: \$(?:wolfgirl|cat|cow|harpy|fox|demon) gte 6,/g,
          applybefore: 'deadwoodForm: true, ',
          expected: 6
        },
        {
          src: '<<run maplebirch.tool.patch.traits.inject(_traitLists)>>',
          applybefore: `<<deadwood-reblooms-transformation-traits "${title}">>\n\t`,
          expected: 1
        },
        {
          srcmatch: /(has: \$demon gte 6,\s*text: )[^\r\n]+/,
          to: `$1maplebirch.t("deadwood-reblooms:${prefix}:demon:text") + ($Breakthroughs.trinity.unlocked ? "" : maplebirch.t("deadwood-reblooms:${prefix}:demon:warning", true)),`,
          expected: 1
        }
      ]
    }
  });

  add(
    title,
    {
      ...translated(`${prefix}:angel`, 'gold', () => V.angel >= 6),
      replace: /^(?:Angel|天使)$/,
      text: () => t(`${prefix}:angel:text`) + (V.Breakthroughs.trinity.unlocked ? '' : maplebirch.t(`deadwood-reblooms:${prefix}:angel:warning`, true))
    },
    { ...translated(`${prefix}:fallenAngel`, 'black', () => V.fallenangel >= 4), replace: /^(?:Fallen Angel|堕天使)$/ },
    { ...translated(`${prefix}:ironWill`, 'silver', () => V.fallenangel >= 4), replace: /^(?:Iron Will|钢铁意志)$/ },
    translated(
      `${prefix}:trinity`,
      () => `deadwood-reblooms-trinity${V.options.textAnimsAll ? ' deadwood-reblooms-trinity-animated' : ''}`,
      () => V.Breakthroughs.trinity.unlocked
    )
  );
  add(
    'Special Traits',
    translated('Breakthroughs:traits:sadomasochist', 'def', () => breakthroughs.sadomasochist),
    ...breakthroughs.attributes.map(id => translated(`Breakthroughs:traits:${id}`, breakthroughs.progress[id].colour, () => V.Breakthroughs.traits[id])),
    translated('Breakthroughs:traits:incorrigible', 'silver', () => V.Breakthroughs.traits.incorrigible)
  );
}
