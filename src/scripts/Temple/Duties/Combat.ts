export default function Combat(core: typeof maplebirch): void {
  core.tool.patch.traits.add({
    title: 'General Traits',
    name: () => lanSwitch('Exorcism', '驱邪之术'),
    colour: 'gold',
    has: () => Boolean(core.get('Temple')?.duties.trained),
    text: () =>
      lanSwitch(
        'You have learnt to drive back the creatures that slip through the cracks. Your active attacks and banishment deal 20% more damage to nonhuman creatures.',
        '你已学会抵御从裂隙中钻出的异物。你对非人生物的主动攻击与放逐伤害提高 20%。'
      )
  });

  core.tool.inject({
    widgetPassage: {
      Widgets: [
        {
          src: '<<set _thedamage to (2 * _defiance * ($physique / 4000))>>',
          applyafter: '\n\t\t<<deadwood-reblooms-temple-exorcism-defiance _args[2]>>',
          expected: 1
        },
        { src: '<<npcdamage _args[1]>>', to: '<<npcdamage _args[1] _args[2]>>', expected: 1 }
      ],
      'Widgets NPC Damage': [
        { src: '<<widget "npcdamage">>', applyafter: '\n\t<<deadwood-reblooms-temple-exorcism-npcs _args[0] _args[1]>>', expected: 1 },
        { src: '$NPCList[_args[0]].health -= _thedamage', to: '$NPCList[_args[0]].health -= _exorcismHits[_args[0]]', expected: 1 },
        { src: '$NPCList[_npctodamage].health -= (_thedamage/_enemydivide)', to: '$NPCList[_npctodamage].health -= _exorcismHits[_npctodamage]', expected: 1 }
      ],
      'Widgets Effects Hands': [
        {
          src: '<<set $NPCList[_npctodamage].health -= _thedamage>>',
          applybefore: '<<deadwood-reblooms-temple-exorcism-damage $NPCList[_npctodamage] _thedamage>><<set _thedamage to _exorcismDamage>>\n\t\t\t\t',
          expected: 1
        }
      ],
      'Widgets Combat Tentacle Adv': [
        // 乘法作为单个宏入参求值，避免记录量与实际扣血不同。
        {
          srcmatch: /<<tentacle_record "(damage|banish)" `?([^`>\r\n]+ \* _multi)`?>>/g,
          to: '<<tentacle_record "$1" `$2`>>',
          expected: 4
        },
        {
          src: '<<set $_amount to _args[1] or 1>>',
          applyafter: '\n\t<<deadwood-reblooms-temple-exorcism-record $_type $_amount `_args[2] ?? _tentacle` _args[3]>><<set $_amount to _exorcismDamage>>',
          expected: 1
        },
        // 项圈电击与圣印反伤由敌人的接触触发，保留原伤害。
        { src: '<<tentacle_record "damage" 3>>', to: '<<tentacle_record "damage" 3 _tentacle "passive">>', expected: 1 },
        { src: '<<tentacle_record "banish" 12>>', to: '<<tentacle_record "banish" 12 _tentacle "passive">>', expected: 1 },
        // 格威岚的保护反噬也降低本体生命，仍属于被动效果。
        { srcmatch: /<<defiance 5>>(?=\s*<<\/if>>\s*<<arousal -500>>)/g, to: '<<defiance 5 undefined "passive">>', expected: 3 }
      ],
      'Widgets Combat Man-Combat': [
        { src: '<<arousal -1000>><<llarousal>><<defiance 5 _n>>', to: '<<arousal -1000>><<llarousal>><<defiance 5 _n "passive">>', expected: 1 },
        { src: '<<pain -8>><<llpain>><<defiance 5 _n>>', to: '<<pain -8>><<llpain>><<defiance 5 _n "passive">>', expected: 1 }
      ],
      'Widgets Struggle': [
        // 只给主动咬退、甩脱和喷雾标记。装备反伤与满足离开仍沿原版结算。
        { src: '<<struggle_part_init "mouth">>', to: '<<struggle_part_init "mouth" "active">>', expected: 1 },
        { srcmatch: /<<struggle_part_init _actionpart>>/g, to: '<<struggle_part_init _actionpart "active">>', expected: 2 },
        {
          srcmatch: /<<set \$struggle\.enemy\[_i\]\.health -= 1>>(?=\s*<<\/if>>\s*<<\/if>>\s*<<\/for>>)/,
          to: '<<deadwood-reblooms-temple-exorcism-damage $struggle.enemy[_i] 1 `_args[1] is "active" ? "active" : "passive"`>><<set $struggle.enemy[_i].health -= _exorcismDamage>>',
          expected: 1
        },
        {
          srcmatch: /<<set \$struggle\.enemy\[_i\]\.health -= 1>>(?=\s*<<else>>\s*<span class="teal">)/,
          to: '<<deadwood-reblooms-temple-exorcism-damage $struggle.enemy[_i] 1>><<set $struggle.enemy[_i].health -= _exorcismDamage>>',
          expected: 1
        }
      ]
    }
  });
}
