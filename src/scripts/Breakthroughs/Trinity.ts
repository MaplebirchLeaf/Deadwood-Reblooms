// ./src/scripts/Breakthroughs/Trinity.ts

export default function (maplebirch: typeof window.maplebirch) {
  const transformation = maplebirch.char.transformation as typeof maplebirch.char.transformation & TrinityTransformation;
  const active = () => maplebirch.get('Breakthroughs')?.divineTransformations.trinity === true && V.settings.transformDivineEnabled;

  transformation.hooks.change.add('deadwood-reblooms-trinity', context => {
    if (active() && ['angel', 'fallen', 'demon'].includes(context.name) && context.change < 0) context.change = 0;
  });
  transformation.hooks.divine.add(
    'deadwood-reblooms-trinity',
    context => {
      if (!active()) return;
      // 各形态每次只结算一次，沿用原版阶段、部件与提示。
      context.widget = undefined;
      if (V.angel > 0 || V.angelbuild >= 25) transformation.wikifier('angelTransform', V.angel);
      if (V.demon > 0 || V.demonbuild >= 5) transformation.wikifier('demonTransform', V.demon);
      if (V.fallenangel >= 2) transformation.wikifier('fallenButNotOut', V.fallenangel);
      V.specialTransform = V.angel > 0 || V.demon > 0 || V.fallenangel >= 2 ? 1 : 0;
    },
    100
  );

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Mirror': [
        {
          // 重复使用原版整张形态卡，保留每种部件的样式、颜色与隐藏选项。
          srcmatch: /<<if _divine>>(?=\s*<div @class="_animal)/,
          applybefore:
            '<<set _trinity_divine to _divine>>' +
            '<<for _divine range (maplebirch.get("Breakthroughs")?.divineTransformations.trinity ? ["angel", "fallenangel", "demon"].filter(name => V[name] > 1) : [_divine])>>',
          expected: 1
        },
        {
          src: '<<if $angel gt 1',
          applyafter: ' and _divine is "angel"',
          expected: 1
        },
        {
          src: '<<elseif $fallenangel gt 1',
          applyafter: ' and _divine is "fallenangel"',
          expected: 1
        },
        {
          src: '<<elseif $demon gt 1',
          applyafter: ' and _divine is "demon"',
          expected: 1
        },
        {
          src: '<<if _animal>>',
          applybefore: '<</for>><<set _divine to _trinity_divine>>',
          expected: 1
        }
      ],
      'Transformation Widgets': [
        {
          // 三位一体保留堕天使，不再由原版互斥分支强制替换成另一种形态。
          srcmatch: /(<<widget "(?:fallenDescend|fallenTransform)">>)([\s\S]*?)(<<\/widget>>)/g,
          to: '$1<<if not ($settings.transformDivineEnabled and maplebirch.get("Breakthroughs")?.divineTransformations.trinity)>>$2<</if>>$3',
          expected: 2
        },
        {
          src: '$specialTransform isnot 1>>',
          to: '($specialTransform isnot 1 or maplebirch.get("Breakthroughs")?.divineTransformations.trinity)>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      // 复用原版本次祈祷的 $rng。81–90 共十个结果，保留三种原版存在的区间。
      'Temple Prayer': [
        {
          src: '<<if $rng is 100 or $rng gte 91 and $worn.neck.name is "holy pendant">>',
          to:
            '<<if maplebirch.get("Breakthroughs").divineTransformations.canContact and $rng gte 81 and $rng lte 90>>' +
            '<<deadwood-reblooms-trinity-contact>>' +
            '<<elseif $rng is 100 or $rng gte 91 and $worn.neck.name is "holy pendant">>' +
            '<<set $Breakthroughs.divine_transformations.prayer.holy to true>>',
          expected: 1
        },
        {
          src: '<<elseif $rng is 99 or $rng gte 91 and $worn.neck.name is "stone pendant">>',
          applyafter: '<<set $Breakthroughs.divine_transformations.prayer.stone to true>>',
          expected: 1
        },
        {
          src: '<<elseif $rng is 98 or $rng gte 91 and $worn.neck.name is "dark pendant">>',
          applyafter: '<<set $Breakthroughs.divine_transformations.prayer.dark to true>>',
          expected: 1
        }
      ]
    }
  });

  maplebirch.tool.patch.traits.add({
    title: 'Transformation Traits',
    name: () => maplebirch.t('deadwood-reblooms:Breakthroughs:divineTransformations:trait:trinity:name'),
    colour: () => `deadwood-reblooms-trinity${V.options.textAnimsAll ? ' deadwood-reblooms-trinity-animated' : ''}`,
    has: () => maplebirch.get('Breakthroughs')!.divineTransformations.trinity,
    text: () => maplebirch.t('deadwood-reblooms:Breakthroughs:divineTransformations:trait:trinity:text')
  });
}
