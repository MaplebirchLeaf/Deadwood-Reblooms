import Harbour from './Undead/Harbour';
import Coins from './Undead/Coins';

export default function Undead(core: typeof maplebirch): void {
  Harbour(core);
  Coins(core);

  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-undead-moon', passage: ['Pirate Deck', 'Beach'] });
  core.tool.macro.before('museumtalk', function () {
    if (core.passage.title === 'Museum') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-coin-museum-link>><<deadwood-reblooms-harbour-museum-tag>>');
  });
  core.tool.inject({
    widgetPassage: {
      Widgets: [
        // 共用反抗结算在最终多人分流前缩放一次，不依赖其他模组追加的目标参数。
        {
          src: '* _defiance * ($physique / 4000))>>',
          applyafter: '<<if maplebirch.get("MoreTransformations")?.undead.active>><<set _thedamage *= 0.5>><</if>>',
          expected: 1
        },
        {
          src: '<<set $arousal += _change>>',
          to: '<<set $arousal += (maplebirch.get("MoreTransformations")?.undead.arousal(_change) ?? _change)>>',
          expected: 1
        }
      ],
      'Widgets Sleep': [
        // 诅咒与原有噩梦只结算一次，冻结和回放不额外触发诅咒压力。
        {
          src: '<<if $nightmares gte 1 and $controlled is 0>>',
          to: '<<if ($nightmares gte 1 and $controlled is 0) or (maplebirch.get("MoreTransformations")?.undead.active and !$statFreeze and !$replayScene and !$frozenValues)>>',
          expected: 1
        },
        // 原版逐项扣除疲劳，合计本小时恢复后乘 0.5，时间推进与其他睡眠结算不变。
        {
          src: '<<set $tiredness -= 200>>',
          applybefore: '<<set $_undead_sleep_start to $tiredness>>',
          expected: 1
        },
        {
          src: '<<set $tiredness -= $_bonusFatigueLoss>>',
          applyafter: '<<if maplebirch.get("MoreTransformations")?.undead.active>><<set $tiredness to ($tiredness + $_undead_sleep_start) * 0.5>><</if>>',
          expected: 1
        },
        {
          src: '<<set $arousal += 10>>',
          to: '<<set $arousal += (maplebirch.get("MoreTransformations")?.undead.arousal(10) ?? 10)>>',
          expected: 1
        }
      ],
      'Widgets Wraith': [
        {
          src: '<<set $arousal += (_args[0] * 3)>>',
          to: '<<set $arousal += (maplebirch.get("MoreTransformations")?.undead.arousal(_args[0] * 3) ?? _args[0] * 3)>>',
          expected: 1
        }
      ]
    }
  });
}
