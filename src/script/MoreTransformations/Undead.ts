import Harbour from './Undead/Harbour';
import Coins from './Undead/Coins';

export default function Undead(core: typeof maplebirch): void {
  Harbour(core);
  Coins(core);

  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-undead-moon', passage: ['Pirate Deck', 'Beach'] });
  core.tool.macro.before('museumtalk', function () {
    if (core.passage.title === 'Museum') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-coin-museum-link>><<deadwood-reblooms-harbour-museum-tag>>');
  });
  const { undead } = core.get('MoreTransformations')!;
  // 海岛和高塔的计时另算原版饥饿。保留剧情进食和鸟巢倒计时。
  core.tool.macro.before('hunger', function () {
    if (undead.active && this.args[0] > 0 && this.contextHas(ctx => ctx.name === 'island_pass' || ctx.name === 'bird_pass')) this.args[0] = 0;
  });
  core.tool.macro.before('tiredness', function () {
    if (!undead.active || this.args[0] >= 0) return;
    if (this.contextHas(ctx => ctx.name === 'sewerssleephour') || /(?: Lesson Sleep|^Docks Lunch Sleep|^Watching the Forest Nap)$/.test(V.passage)) this.args[0] *= 0.5;
  });

  // 每小时只折半本次实际恢复量。睡床额外计入床伴、窗帘或巢穴加成。
  const sleep = {
    srcmatchgroup: /<<set \$tiredness -= 200>>[\s\S]*?<<set \$tiredness -= _traumaToSleep>>\s*<<\/if>>/,
    to: '<<set _restStart to $tiredness>>$&<<if maplebirch.get("MoreTransformations").undead.active>><<set $tiredness to ($tiredness + _restStart) / 2>><</if>>',
    expected: 1
  };
  core.tool.inject({
    locationPassage: { 'Mine Sleep': [sleep], 'Moor Abduction Sleep': [sleep] },
    widgetPassage: {
      Widgets: [
        {
          src: '<<set $arousal += _change>>',
          to: '<<set $arousal += (maplebirch.get("MoreTransformations")?.undead.arousal(_change) ?? _change)>>',
          expected: 1
        }
      ],
      'Widgets Livestock': [sleep],
      'Widgets Sleep': [
        { ...sleep, srcmatchgroup: /<<set \$tiredness -= 200>>[\s\S]*?<<set \$tiredness -= \$_bonusFatigueLoss>>/ },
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
