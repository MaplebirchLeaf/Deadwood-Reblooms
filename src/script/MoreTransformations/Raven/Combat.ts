export default function Combat(core: typeof maplebirch): void {
  core.tool.macro.after(
    'endcombat',
    () => {
      V.MoreTransformations.raven.disparaged = 0;
    },
    ':storyinit'
  );
  // 原版以 hitstat 标记击打。只匹配同一行的疼痛结算，排除颈部束缚与窒息。
  const impact = /<<violence ([1-9]\d*)>>(?=(?:(?!<<violence|<<bruise neck>>)[^\r\n])*<<hitstat>>)/g;
  const armour = "`maplebirch.get('MoreTransformations').raven.armour`";
  const speech = "maplebirch.get('MoreTransformations').raven.speech";

  core.tool.inject({
    widgetPassage: {
      'Widgets Combat Man-Combat': [
        { srcmatchgroup: impact, to: `<<violence $1 1 1 ${armour}>>`, expected: 40 },
        { src: '<<hitstat>><<violence 10>>', to: `<<hitstat>><<violence 10 1 1 ${armour}>>`, expected: 1 },
        {
          srcmatchgroup: /<<violence (10|5|20|2|`\(\$spankobject is "paddle" \? 10 : 5\)`) 1 1 1 _n>>/g,
          to: `<<violence $1 1 1 ${armour} _n>>`,
          expected: 4
        }
      ],
      'Widgets Combat Beast': [{ srcmatchgroup: impact, to: `<<violence $1 1 1 ${armour}>>`, expected: 4 }],
      'Widgets Combat Tentacle Test': [
        // 六个固定触手击打分支接入覆羽减伤。
        { srcmatchgroup: impact, to: `<<violence $1 1 1 ${armour}>>`, expected: 6 }
      ],
      'Widgets Combat Tentacle Adv': [
        // 进阶触手战的六个固定击打分支使用相同减伤。
        { srcmatchgroup: impact, to: `<<violence $1 1 1 ${armour}>>`, expected: 6 }
      ],
      'Widgets Actions Speak': [
        // 只放宽讥讽的第二次机会，保留原版发声、目标与自愿状态的外层判断。
        {
          srcmatch: /\$angelforgive isnot 1(?= and \$enemytype is "man")/,
          to: `($angelforgive isnot 1 or maplebirch.get('MoreTransformations').raven.retry)`,
          expected: 1
        }
      ],
      'Widgets Effects Man': [
        // 言语和主动动作中的十三个固定击打分支接入覆羽减伤。
        { srcmatchgroup: impact, to: `<<violence $1 1 1 ${armour}>>`, expected: 13 },
        // 在原版清空动作前，用临时变量记录本次融合资格。
        {
          src: '<<if $mouthaction is "mock" or $mouthaction is "disparage">>',
          applyafter: `<<set _raven_omen to $mouthaction is "disparage" and $combat is 1 and $consensual isnot 1 and $enemytype is "man" and ($angelforgive isnot 1 or maplebirch.get('MoreTransformations').raven.retry) and maplebirch.get('MoreTransformations').raven.omen>>`,
          expected: 1
        },
        // 发声失败不会到达这里，不扣次数。计数随存档保存，读档不会补回机会。
        {
          src: '<<set $mockaction to $NPCList[$mouthtarget].insecurity>>',
          applyafter: '<<if _raven_omen>><<set $MoreTransformations.raven.disparaged to $angelforgive is 1 ? $MoreTransformations.raven.disparaged + 1 : 1>><</if>>',
          expected: 1
        },
        // 在语文成绩结算后乘上演说倍率，包含模拟人生提供的 S 级成绩。
        {
          srcmatchgroup: /(<<\w+ `|<<set \$enemyanger -= \d+ \* )([^`\r\n<>]*1 \+ \$englishtrait[^`\r\n<>]*)(?=`|>>)/g,
          to: `$1($2) * ${speech}`,
          expected: 10
        },
        // 嘲讽沿用原版 brat 的最终数值，仅额外恢复本次的创伤与疼痛。
        {
          srcmatch: /<<brat `([^`\r\n]*\$englishtrait[^`\r\n]*)` \$mouthtarget>>/,
          to: '$&<<if _raven_omen>><<combattrauma `-($1)`>><<if $pain gt 0>><<set _raven_pain to $pain>><<set $pain *= 0.85>><<painclamp>><<if $pain lt _raven_pain>><<lpain>><</if>><</if>><</if>>',
          expected: 1
        },
        // 只有非自愿嘲讽分支的自控恢复翻倍，自愿分支的 submission 不变。
        {
          srcmatch: /<<combatcontrol `([^`\r\n]*\$englishtrait[^`\r\n]*)`>>/,
          to: '<<combatcontrol `$1 * (_raven_omen ? 2 : 1)`>>',
          expected: 1
        },
        // 技能等级带来的额外言语效果使用同一演说倍率。
        { srcmatchgroup: /\(10 \* \$englishtrait\)/g, to: `(10 * $englishtrait) * ${speech}`, expected: 3 },
        // 在减怒钳制结果之后追加演说倍率，保留原版钳制表达式。
        {
          srcmatchgroup: /Math\.clamp\((?:25|100) - \$englishtrait \* 20, (?:\$enemyangermax \/ -[24]|0), \$enemyangermax \/ 2\)/g,
          applyafter: ` * ${speech}`,
          expected: 6
        }
      ]
    }
  });
}
