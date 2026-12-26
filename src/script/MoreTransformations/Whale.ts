export default function Whale(core: typeof maplebirch): void {
  const { tool } = core;
  const { whale } = core.get('MoreTransformations')!;

  tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-whale-rest', passage: 'Rocks Pool' });
  tool.addTo('SkillsBonusDisplay', 'deadwood-reblooms-whale-skill');
  tool.macro.wrap(
    'swimmingskilluse',
    function (next) {
      // 这三处只是在谈游泳，原版仍会给泳技经验。
      if (['Mason Pond Chat', 'Sea Pair Distance', 'Sea Pair Stay'].includes(V.passage)) return next();
      if (V.MoreTransformations.whale.swim === 0 && ['Sea Beach', 'Sea Rocks', 'Sea Docks', 'Sea Cliffs', 'Lake Depths'].includes(V.passage))
        new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-whale-reaction "swim">>');
      const result = next();
      whale.grow('swim');
      return result;
    },
    ':storyinit'
  );
  tool.macro.after('wateraction', () => whale.grow('dive', T.waterActionTime), ':storyinit');

  // 等玩家决定留在水面后再让原版生成船员。按最慢一划预留氧气，完全鲸化只需一半。
  tool.macro.wrap('sea4', function (next) {
    if (T.whale_net || !whale.enabled || !isTransformationPartEnabled('traits', 'deep_diver')) return next();
    if (V.oxygen < (V.maplebirch.transformation.whale.level >= 6 ? 22.5 : 45)) return next();
    new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-whale-net>>');
  });

  // 原版先按泳技求耗时，再用同一个秒数扣氧。鲸化缩短的时间同样计入潜水进度。
  tool.inject({
    widgetPassage: {
      Widgets: [
        { src: '<<pass _waterActionTime sec>>', applybefore: '<<if $maplebirch.transformation.whale.level gte 6>><<set _waterActionTime to Math.ceil(_waterActionTime / 2)>><</if>>', expected: 1 },
        { src: '$oxygen -= _waterActionTime * 10', applyafter: ' * (isTransformationPartEnabled("traits", "deep_diver") ? 0.25 : 1)', expected: 1 }
      ]
    }
  });
}
