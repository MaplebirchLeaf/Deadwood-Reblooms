export default function Horse(core: typeof maplebirch): void {
  const { macro } = core.tool;
  const { horse } = core.get('MoreTransformations')!;
  const hint = '<<transform-hint "horse" "softbrown">>';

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
      if (V.passage === 'Riding School Lesson Grab' && this.args[0] === 60) horse.grow(5);
    },
    ':storyinit'
  );
  macro.before(
    'bird_pass',
    () => {
      if (V.passage === 'Moor Horse Riding' && V.maplebirch.transformation.horse.build > 0 && core.get('DeadwoodReblooms')!.random.percent() <= 30) horse.grow(1);
    },
    ':storyinit'
  );
  macro.wrap(
    'farm_brush',
    function (next) {
      if (V.passage === 'Farm Horses Brush') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-horse-reaction "brush">>');
      const result = next();
      if (V.passage === 'Farm Horses Chase' && V.maplebirch.transformation.horse.build > 0) horse.grow(1);
      return result;
    },
    ':storyinit'
  );

  // 雷米的马群在田野和冬棚共用梳毛动作，沿用原版喂苹果、拔木刺等事件积累的信任。
  macro.after('tending', function () {
    if (this.args[0] === 6 && horse.groom) horse.grow(1);
  });
  macro.after('lstress', function () {
    if (horse.enabled && (V.passage === 'Riding School Lesson Grab' || horse.groom)) new core.SugarCube.Wikifier(this.output, hint);
  });
  macro.before('tendingdifficulty', function () {
    if (V.passage !== 'Livestock Field Horse Brush' && V.passage !== 'Livestock Barn Horse Brush') return;
    if (this.args[0] === 700 && this.args[1] === 1000 && isTransformationPartEnabled('horse', 'ears')) {
      this.args[0] = 600;
      T.horse_warning = true;
    }
  });

  macro.wrap(
    'actionskick',
    function (next) {
      if (!isTransformationPartEnabled('traits', 'hooves')) return next();
      const pain = V.pain <= 20 ? 1 : V.pain <= 60 ? 2 : 3;
      new core.SugarCube.Wikifier(this.output, core.t(`deadwood-reblooms:combat:hooves:kick:${pain}`));
    },
    ':storyinit'
  );

  const progress = `<<if maplebirch.get("MoreTransformations").horse.enabled and $maplebirch.transformation.horse.build gt 0>>${hint}<</if>>`;
  core.tool.inject({
    locationPassage: {
      'Farm Horses Brush': [{ src: '<<athleticsdifficulty 1 1000>><<gtiredness>>', applyafter: '\n' + progress, expected: 1 }],
      'Moor Horse Riding': [{ src: '<<set $moormove to "horse">><</link>>', applyafter: '\n' + progress, expected: 1 }]
    },
    widgetPassage: {
      'Widgets BeastEjaculation': [
        {
          srcmatchgroup: /<<if _npcisFoxType>>/g,
          applybefore: '<<if ["horse", "horseboy", "horsegirl"].includes($NPCList[_beastSlot].type) and maplebirch.get("MoreTransformations").horse.enabled>><<transform "horse" 1>><</if>>',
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
