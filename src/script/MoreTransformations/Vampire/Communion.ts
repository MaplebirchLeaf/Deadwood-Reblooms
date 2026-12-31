export default function Communion(core: typeof maplebirch): void {
  const { vampire } = core.get('MoreTransformations')!;
  const { macro } = core.tool;
  const { State } = core.dynamic;

  // 庄园共餐等场景按玩家吃下的份量计，不能按扣除的双人份食材计。
  macro.before('nourish', function () {
    const [key, portions = 1] = this.args;
    if (key === 'bread') vampire.communion(portions, 0);
    if (key === 'red_wine') vampire.communion(0, portions);
  });
  if (!core.get('Resolve')) {
    macro.before('kitchenDisplay', function () {
      if (vampire.infected && ['Kitchen', 'Eden Kitchen', 'Farm Kitchen', 'Deadwood Reblooms Property Kitchen'].includes(V.passage)) {
        new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-vampire-meal>>');
      }
    });
  }

  State.add('gate', 'deadwood-reblooms-vampire-mass', {
    extra: { passage: ['Temple Mass', 'Temple Mass Angel', 'Temple Mass Demon', 'Temple Mass Fallen Angel'] },
    cond: () => vampire.infected,
    output: 'deadwood-reblooms-vampire-mass'
  });

  // 艾弗里让玩家放回酒杯时也会拿出红酒道具。先抿一口再喝完只算一杯。
  const meals: Record<string, [bread: number, wine: number]> = {
    'Whitney Home Dawn Breakfast Toast Eat': [1, 0],
    'Avery Date Wine': [0, 0.25],
    'Avery Party Drink': [0, 0.25],
    'Dance Job Party Drink': [0, 1],
    'Dance Job Party Booze': [0, 1],
    'Mansion Return Drink Provoke': [0, 0.25],
    'Mansion Return Drink Drink': [0, 1],
    'Mansion Return Drink Drink 2': [0, 0.75]
  };
  State.add('gate', 'deadwood-reblooms-vampire-meals', {
    extra: { passage: Object.keys(meals) },
    cond: () => vampire.infected && (!V.passage.startsWith('Mansion Return Drink') || V.avery_mansion_drink === 'red'),
    action: () => vampire.communion(...meals[V.passage])
  });
  macro.before('drunk', () => {
    if (vampire.infected && (V.passage === 'Temple Cloister Explore 7' || (V.passage === 'Mansion Return Drink' && V.avery_mansion_drink === 'red'))) vampire.communion(0, 0.25);
  });
}
