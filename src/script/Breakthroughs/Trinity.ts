import Combat from './Trinity/Combat';

export default function Trinity(maplebirch: typeof window.maplebirch) {
  Combat(maplebirch);
  const transformation = maplebirch.char.transformation;
  const active = () => V.settings.transformDivineEnabled && V.Breakthroughs.trinity.unlocked;

  transformation.hooks.change.add('deadwood-reblooms-trinity', context => {
    if (active() && ['angel', 'fallen', 'demon'].includes(context.name) && context.change < 0) context.change = 0;
  });
  transformation.hooks.divine.add(
    'deadwood-reblooms-trinity',
    context => {
      if (!active()) return;
      context.widget = undefined;
      if (V.angel > 0 || V.angelbuild >= 25) transformation.wikifier('angelTransform', V.angel);
      if (V.demon > 0 || V.demonbuild >= 5) transformation.wikifier('demonTransform', V.demon);
      if (V.fallenangel >= 2) transformation.wikifier('fallenButNotOut', V.fallenangel);
      V.specialTransform = V.angel > 0 || V.demon > 0 || V.fallenangel >= 2 ? 1 : 0;
    },
    100
  );
  // 三位一体下保留原有形态，只跳过原版的互斥转换。
  for (const widget of ['fallenDescend', 'fallenTransform']) {
    maplebirch.tool.wrap(
      widget,
      next => {
        if (!active()) return next();
      },
      ':storyinit'
    );
  }

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Mirror': [
        {
          // 重复使用原版整张形态卡，保留每种部件的样式、颜色与隐藏选项。
          srcmatch: /<<if _divine>>(?=\s*<div @class="_animal)/,
          applybefore: '<<set _trinity_divine to _divine>>' + '<<for _divine range ($Breakthroughs.trinity.unlocked ? ["angel", "fallenangel", "demon"].filter(name => V[name] > 1) : [_divine])>>',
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
          src: '$specialTransform isnot 1>>',
          to: '($specialTransform isnot 1 or $Breakthroughs.trinity.unlocked)>>',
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
            '<<if maplebirch.get("Breakthroughs").trinity.canContact and $rng gte 81 and $rng lte 90>>' +
            '<<deadwood-reblooms-trinity-contact>>' +
            '<<elseif $rng is 100 or $rng gte 91 and $worn.neck.name is "holy pendant">>' +
            '<<set $Breakthroughs.trinity.prayer.holy to true>>',
          expected: 1
        },
        {
          src: '<<elseif $rng is 99 or $rng gte 91 and $worn.neck.name is "stone pendant">>',
          applyafter: '<<set $Breakthroughs.trinity.prayer.stone to true>>',
          expected: 1
        },
        {
          src: '<<elseif $rng is 98 or $rng gte 91 and $worn.neck.name is "dark pendant">>',
          applyafter: '<<set $Breakthroughs.trinity.prayer.dark to true>>',
          expected: 1
        }
      ]
    }
  });
}
