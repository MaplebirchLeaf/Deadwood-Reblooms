export default function Horse(core: typeof maplebirch): void {
  const { macro } = core.tool;

  core.tool.onInit(() => {
    const body = Weather.BodyTemperature;
    const set = body.set.bind(body);
    body.set = (value: number) => {
      const current = body.get();
      const base = Weather.tempSettings.baseBodyTemperature;
      // 汗血只缓和偏离正常体温的变化，回暖和降温不受阻。
      if (isTransformationPartEnabled('traits', 'sweatblood') && Math.abs(value - base) > Math.abs(current - base)) value = (value + current) / 2;
      set(value);
    };
  });

  // 汉化按整行替换原版链接，成长随玩家实际选择的动作结算。
  macro.after(
    'drugs',
    function () {
      if (V.passage === 'Riding School Lesson Grab' && this.args[0] === 60) core.char.transformation.wikifier('transform', 'horse', 5);
    },
    ':storyinit'
  );
  macro.before(
    'bird_pass',
    () => {
      if (V.passage === 'Moor Horse Riding' && V.maplebirch.transformation.horse.build > 0 && core.get('DeadwoodReblooms')!.random.percent() <= 30)
        core.char.transformation.wikifier('transform', 'horse', 1);
    },
    ':storyinit'
  );
  macro.after(
    'farm_brush',
    () => {
      if (V.passage === 'Farm Horses Chase' && V.maplebirch.transformation.horse.build > 0) core.char.transformation.wikifier('transform', 'horse', 1);
    },
    ':storyinit'
  );
  macro.wrap(
    'actionskick',
    function (next) {
      if (!isTransformationPartEnabled('traits', 'hooves')) return next();
      const pain = V.pain <= 20 ? 1 : V.pain <= 60 ? 2 : 3;
      new core.SugarCube.Wikifier(this.output, core.t(`deadwood-reblooms:combat:hooves:kick:${pain}`));
    },
    ':storyinit'
  );

  const hint = '<<transform-hint "horse" "softbrown">>';
  const progress = `<<if $maplebirch.transformation.horse.build gt 0>>${hint}<</if>>`;
  core.tool.inject({
    locationPassage: {
      'Riding School Lesson Grab': [{ src: '<<garousal>><<lstress>>', applyafter: '\n' + hint, expected: 1 }],
      'Farm Horses Brush': [{ src: '<<athleticsdifficulty 1 1000>><<gtiredness>>', applyafter: '\n' + progress, expected: 1 }],
      'Moor Horse Riding': [{ src: '<<set $moormove to "horse">><</link>>', applyafter: '\n' + progress, expected: 1 }]
    },
    widgetPassage: {
      'Widgets BeastEjaculation': [
        {
          srcmatchgroup: /<<if _npcisFoxType>>/g,
          applybefore: '<<if ["horse", "horseboy", "horsegirl"].includes($NPCList[_beastSlot].type)>><<transform "horse" 1>><</if>>',
          expected: 14
        }
      ],
      'Widgets Effects Man': [
        {
          srcmatchgroup: /<<defiance 5 \$feettarget>>/g,
          to: '<<defiance `isTransformationPartEnabled("traits", "hooves") ? 15 : 5` $feettarget>>',
          expected: 2
        }
      ]
    }
  });
}
