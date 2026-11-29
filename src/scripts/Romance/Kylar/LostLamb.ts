import { restore } from '../../../modules/Romance/Kylar/LostLamb';

export default function LostLamb(core: typeof maplebirch): void {
  const { tool } = core;

  // 独立于模块开关注册，在新页面正文前恢复梦中存档。
  tool.addTo('Header', () => restore(core));
  const lamb = core.get('Romance')?.kylar.lostLamb;
  if (!lamb) return;

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-lost-lamb-entry', passage: 'Manor Kylar Room' },
    { widget: 'deadwood-reblooms-lost-lamb-bishop-link', passage: ['Temple Confessor Intro Ask', 'Deadwood Reblooms Temple Bishop', 'Deadwood Reblooms Temple Monstrance'] }
  );
  tool.patch.traits.add({
    title: 'General Traits',
    name: () => lanSwitch('Dream Scar', '梦痕'),
    colour: 'black',
    has: () => lamb.reward,
    text: () =>
      lanSwitch(
        'You remember the way back from a dream. The ongoing stress caused by nightmares during sleep is reduced by 25%.<<if maplebirch.get("Resolve")>> Dread gained on waking from nightmares is also reduced by 25%.<</if>>',
        '你记得从梦中归来的路。睡眠中因噩梦持续增加的压力减少 25%。<<if maplebirch.get("Resolve")>>噩梦醒后的恐惧增长也减少 25%。<</if>>'
      )
  });

  tool.inject({
    locationPassage: {
      'Manor Kylar Word 2': [{ src: '<<effects>>', applyafter: '\n<<set $Romance.kylar.lost_lamb.recalled to true>>', expected: 1 }],
      // 原版绑架后的睡眠独立于 sleephour，同样减轻持续噩梦压力。
      'Moor Abduction Sleep': [
        {
          srcmatch: /(?<=<<if \$nightmares gte 1 and \$controlled is 0>>\s*<<stress )6(?=>>)/,
          to: "`maplebirch.get('Romance').kylar.lostLamb.nightmareStress`",
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Widgets Sydney': [
        {
          src: '<<widget "sydneyOptionsTalk">>',
          applyafter: '\n<<deadwood-reblooms-lost-lamb-sydney-link>>',
          expected: 1
        }
      ],
      'Gwylan Widgets': [
        {
          src: '<<widget "gwylanOptionsSpecial">>',
          applyafter: '\n<<deadwood-reblooms-lost-lamb-gwylan-link>>',
          expected: 1
        }
      ],
      // 原版 journal 在 statFreeze 时提前退出，不能用尾部区域展示演绎日志。
      'Widgets Journal': [
        {
          src: '<<widget "journal">>',
          applyafter: '\n<<if maplebirch.get("Romance").kylar.lostLamb.active>><<deadwood-reblooms-lost-lamb-journal>><<exit>><</if>>',
          expected: 1
        }
      ],
      // 按每小时结算后的钳位定位，兼容其它模组扩展噩梦条件，梦痕只减轻真实噩梦的压力。
      'Widgets Sleep': [
        {
          srcmatch: /(?<=<<stress )6(?=>>\s*<<\/if>>\s*<<sleep_clamp>>)/,
          to: "`$nightmares gte 1 and $controlled is 0 ? maplebirch.get('Romance').kylar.lostLamb.nightmareStress : 6`",
          expected: 1
        }
      ]
    }
  });
}
