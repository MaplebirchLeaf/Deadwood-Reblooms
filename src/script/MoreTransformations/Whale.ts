export default function Whale(core: typeof maplebirch): void {
  const { tool } = core;
  const { whale } = core.get('MoreTransformations')!;

  tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-whale-rest', passage: 'Rocks Pool' });
  tool.addTo('SkillsBonusDisplay', 'deadwood-reblooms-whale-skill');
  tool.macro.after('swimmingskilluse', () => whale.grow('swim'), ':storyinit');
  tool.macro.after('wateraction', () => whale.grow('dive', T.waterActionTime), ':storyinit');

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
