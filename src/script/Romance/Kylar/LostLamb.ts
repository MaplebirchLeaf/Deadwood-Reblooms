import { restore } from '../../../module/Romance/Kylar/LostLamb';

export default function LostLamb(core: typeof maplebirch): void {
  const { tool } = core;

  // 独立于模块开关注册，在新页面正文前恢复梦中存档。
  tool.addTo('Header', () => restore(core));
  const lamb = core.get('Romance')?.kylar.lostLamb;
  if (!lamb) return;

  // 梦中的日志有独立内容，离开梦境后交回原版。
  tool.wrap(
    'journal',
    function (next) {
      if (!lamb.active) return next();
      new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-lost-lamb-journal>>');
    },
    ':storyinit'
  );

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-kylar-clue-reaction', passage: 'Manor Tape 4' },
    { widget: 'deadwood-reblooms-lost-lamb-bishop-link', passage: 'Temple Confessor Intro Ask' }
  );
  tool.macro.before('gwylanOptionsSpecial', function () {
    new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-lost-lamb-gwylan-link>>');
  });
  tool.inject({
    locationPassage: {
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
