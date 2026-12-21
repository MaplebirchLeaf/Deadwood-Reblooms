import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function Growth(core: MaplebirchCore): void {
  const mod = 'maplebirch.get("Breakthroughs")';

  // 原版只在有效行动已达等级上限时进入每日减压分支。累计次数不受每日减压次数限制。
  const advance = (expected: number) => ({
    srcmatchgroup: /<<if V\.daily\["(promiscuity|deviancy|exhibitionism)Stress" \+ \$_level\]/g,
    to: `<<if $_level is 5>><<run ${mod}.advance("$1")>><</if>>$&`,
    expected
  });

  const clamp = (expected: number) => ({
    srcmatchgroup: /Math\.clamp\(\$(willpower|physique|beauty|exhibitionism|promiscuity|deviancy), 0, (?:100|\$(?:willpowermax|physiquesize|beautymax)(?: \* \$AMCTraits\.\1)?)\)/g,
    to: `${mod}.clamp("$1")`,
    expected
  });

  const combat = (name: 'Promiscuity' | 'Deviancy') => {
    const id = name.toLowerCase();
    return [
      advance(2),
      // 日常六级行动直接增加属性，只有战斗会先检查 120 的上限。
      {
        src: `<<if $${id} lt $_scaled${name}Max>>`,
        applybefore: `<<if $_level is 6 and $Breakthroughs.lock.${id}>><<set $_scaled${name}Max to ${mod}.ceiling("${id}")>><</if>>`,
        expected: 1
      },
      clamp(2)
    ];
  };

  core.tool.inject({
    widgetPassage: {
      'Widgets Promiscuity': combat('Promiscuity'),
      'Widgets Deviancy': combat('Deviancy'),
      'Widgets Exhibitionism': [
        advance(1),
        {
          src: '<<set $exhibitionism to Math.clamp($exhibitionism, 0, 100)>>',
          to: `<<set $exhibitionism to ${mod}.clamp("exhibitionism")>><<deadwood-reblooms-exhibitionism-effects $_level>>`,
          expected: 1
        }
      ],
      Widgets: [clamp(1)],
      'Widgets Clamp': [clamp(6)]
    }
  });
}
