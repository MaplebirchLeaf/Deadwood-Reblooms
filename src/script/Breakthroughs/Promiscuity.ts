import { targetName, text } from './Promiscuity/Labels';
import { activeNPC } from '@/module/Breakthroughs/Promiscuity/Target';
import type { GuideDestination } from '@/module/Breakthroughs/Promiscuity';
import Grip from './Promiscuity/Grip';
import HermEjaculation from './Promiscuity/HermEjaculation';
import NPCDoublePenetration from './Promiscuity/NPCDoublePenetration';

export default function (maplebirch: typeof window.maplebirch) {
  Grip(maplebirch);
  HermEjaculation(maplebirch);
  NPCDoublePenetration(maplebirch);
  const { promiscuity } = maplebirch.get('Breakthroughs')!;
  type GuideHand = 'left' | 'right';

  const direct = (destination: 'vagina' | 'anus', changePosition = false) => {
    const prepare = changePosition ? `switchTo("${destination}", $penistarget)` : `canDirect("offer-${destination}-to-penis", $penistarget)`;
    return `<<if maplebirch.get("Breakthroughs").promiscuity.canAct($penistarget) and maplebirch.get("Breakthroughs").promiscuity.${prepare}>>
      <<set _deadwood_direct to "penis-${destination}", _deadwood_direct_ignore to $promiscuityIgnore, _deadwood_direct_target to $penistarget>>
      <<set $promiscuityIgnore to true, $penisaction to "penisto${destination}">>
    <</if>>`;
  };
  const needsExtraAction = (index: number) => {
    const npc = V.NPCList[index];
    if (!npc || npc.stance === 'topface') return false;
    return ![0, undefined].includes(npc.location?.genitals) || npc.location?.head === 'genitals';
  };
  const distinctDoubleTargets = (first: number, second: number) => first !== second && !!activeNPC(first) && !!activeNPC(second);
  const handTarget = (hand: GuideHand) => V[`${hand}target`];
  const guideLabel = (hand: GuideHand, destination: GuideDestination) => {
    const selected = handTarget(hand);
    const values = { name: targetName(selected), recipient: targetName(V.penistarget) };
    if (destination === 'player-vagina') return text(V.vaginause === 'penis' ? 'action:guidePlayerVaginaDouble' : 'action:guidePlayerVagina', values);
    if (destination === 'player-anus') return text(V.anususe === 'penis' ? 'action:guidePlayerAnusDouble' : 'action:guidePlayerAnus', values);
    return text(destination === 'NPC-vagina' ? 'action:guideNPCVagina' : 'action:guideNPCAnus', values);
  };

  // 显示和结算共用目标判定，原版仍负责技能检定和动作结果。
  for (const [part, label, skill] of [
    ['vagina', 'Vagina', 'Vaginal'],
    ['anus', 'Anus', 'Anal']
  ] as const) {
    const key = skill.toLowerCase();
    maplebirch.combat.actions.reg(
      {
        id: `promiscuity-receive-${key}`,
        actionType: `${part}action`,
        cond: () => promiscuity.canReceive(part),
        display: () => text(`action:straddle${skill}`, { name: targetName(V[`${part}doubletarget`]) }),
        value: () => `BreakthroughsPromiscuityReceive${skill}`,
        color: 'lustful',
        difficulty: `<<${key}difficulty>> <<deadwood-reblooms-promiscuity-rating $${part}doubletarget>> <<combatAwarenessLabel 4>>`,
        order: 2,
        effect: `<<if maplebirch.get("Breakthroughs").promiscuity.canReceive("${part}")>><<set $${part}action to "${part}topenisdouble">><</if>>`
      },
      {
        id: `promiscuity-press-${key}`,
        actionType: 'penisaction',
        cond: () => promiscuity.canAct(V.penistarget) && needsExtraAction(V.penistarget) && promiscuity.canDirect(`offer-${part}-to-penis`, V.penistarget),
        display: () => text(`action:press${label}`, { name: targetName(V.penistarget) }),
        value: () => `BreakthroughsPromiscuityPress${skill}`,
        color: 'lustful',
        difficulty: '<<deadwood-reblooms-promiscuity-rating $penistarget 5>>',
        order: 2,
        effect: direct(part)
      },
      {
        id: `promiscuity-switch-to-${key}`,
        actionType: 'penisaction',
        cond: () => promiscuity.canAct(V.penistarget) && promiscuity.canSwitch(part, V.penistarget),
        display: () => text(`action:switch${label}`, { name: targetName(V.penistarget) }),
        value: () => `BreakthroughsPromiscuitySwitch${skill}`,
        color: 'sub',
        difficulty: '<<peniledifficulty>> <<deadwood-reblooms-promiscuity-rating $penistarget 5>>',
        order: -1,
        effect: direct(part, true)
      }
    );
  }
  maplebirch.combat.actions.reg({
    id: 'promiscuity-tongue-kiss',
    actionType: 'mouthaction',
    cond: () => T.mouthOptions === 'kiss' && promiscuity.canKiss(),
    display: () => text('action:tongueKiss'),
    value: () => 'BreakthroughsTongueKiss',
    color: 'sub',
    difficulty: '<<oraldifficulty>> <<deadwood-reblooms-promiscuity-rating $mouthtarget 3>> <<kissvirginitywarning>> <<NPCVirginityWarning $npc[$npcrow.indexOf($mouthtarget)] "kiss">>',
    order: 2,
    effect: '<<deadwood-reblooms-promiscuity-tongue-kiss>>'
  });

  // 突破后由模组动作提供双插入口，结算仍调用原版双插效果，其他状态保留原版动作。
  maplebirch.combat.actions.modify(
    {
      id: 'promiscuity-double-vaginal-straddle-targets',
      actionType: 'vaginaaction',
      value: 'vaginatopenisdouble',
      cond: () => !promiscuity.canAct(V.vaginadoubletarget) && distinctDoubleTargets(V.vaginatarget, V.vaginadoubletarget)
    },
    {
      id: 'promiscuity-double-anal-straddle-targets',
      actionType: 'anusaction',
      value: 'anustopenisdouble',
      cond: () => !promiscuity.canAct(V.anusdoubletarget) && distinctDoubleTargets(V.anustarget, V.anusdoubletarget)
    },
    { id: 'promiscuity-double-vaginal-offer-targets', actionType: 'penisaction', value: 'penispussydouble', cond: () => distinctDoubleTargets(V.penistarget, V.vaginatarget) },
    { id: 'promiscuity-double-anal-offer-targets', actionType: ['penisaction', 'vaginaaction'], value: 'penisanusdouble', cond: () => distinctDoubleTargets(V.penistarget, V.anustarget) }
  );

  // 左右手沿用原版目标下拉框，引导所选 NPC 的阴茎，动作结算前会再次检查目标与位置。
  for (const hand of ['left', 'right'] as const) {
    const guide = (destination: GuideDestination) => ({
      id: `promiscuity-guide-${hand}-${destination}`,
      actionType: hand === 'left' ? ('leftaction' as const) : ('rightaction' as const),
      cond: () => T[`${hand}Options`] === 'free' && promiscuity.canGuide(handTarget(hand), destination),
      display: () => guideLabel(hand, destination),
      value: () => `BreakthroughsPromiscuityGuide${hand === 'left' ? 'Left' : 'Right'}${destination.replaceAll('-', '')}`,
      color: 'lustful',
      difficulty: () => {
        const level = destination.startsWith('NPC-') || (destination === 'player-vagina' ? V.vaginause : V.anususe) === 'penis' ? 6 : 5;
        return `<<handdifficulty>> <<deadwood-reblooms-promiscuity-rating $${hand}target ${level}>>`;
      },
      effect: `<<deadwood-reblooms-promiscuity-guide "${hand}" "${destination}">>`
    });
    maplebirch.combat.actions.reg(guide('player-vagina'), guide('player-anus'), guide('NPC-vagina'), guide('NPC-anus'));
  }

  // 扩展战斗性行为选项，并接入淫乱突破与数值上限。
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Effects Man': [
        // 男性战斗的全部部位效果结算后再次同步双插，令本回合的插入、拔出和换目标立即反映到状态与 X-ray。
        {
          src: '<<combatLewdityMessage>>',
          applybefore: '<<run maplebirch.get("Breakthroughs").promiscuity.doublePenetration.update()>>\n\n\t\t',
          expected: 1
        },
        // 在原版 Ask 效果入口结算扩展请求，请求对象仍由原版 mouthtarget 选择。
        {
          src: '<<if $mouthaction is "ask" and $askAction is "askchoke" and $askedtochoke isnot 1>>',
          applybefore: '<<deadwood-reblooms-promiscuity-request>>\n\t\t',
          expected: 1
        },
        // 对应动作执行后核对最终目标，再结算成长。
        {
          srcmatchgroup: /<<effects(vagina|anus)topenis>>/g,
          to: '$&<<deadwood-reblooms-promiscuity-result "$1">>',
          expected: 2
        },
        {
          srcmatchgroup: /<<effectspenisto(vagina|anus)>>/g,
          to: '$&<<deadwood-reblooms-promiscuity-result "penis-$1">>',
          expected: 2
        },
        {
          srcmatchgroup: /<<set \$(?:anusdoubletarget to (\$(?:penis|vagina)target)|vaginadoubletarget to (_npcA))>>/g,
          to: '$&<<deadwood-reblooms-promiscuity-settle $1$2>>',
          expected: 3
        },
        // 成功把阴茎从玩家移入阴道双插时，以原版确认承受者的写入为锚点。
        {
          src: '<<set $vaginatarget to _n>>',
          applyafter: '<<deadwood-reblooms-promiscuity-settle _j>>',
          expected: 1
        }
      ],
      'Widgets Actions Speak': [
        // 在原版 Ask 列表读取值之前追加扩展请求，继续使用原版 mouthtarget 选择对象。
        {
          src: '<<set _askValues to Object.values(_askActions)>>',
          applybefore: '<<deadwood-reblooms-promiscuity-request-options>>\n\t\t',
          expected: 1
        }
      ],
      'Widgets Actions Generation': [
        // 仅替换六类双人动作的等级，保留原版难度、认知和警告。
        {
          srcmatchgroup: /(<<case "(?:penis(?:anus|pussy)double|(?:vagina|anus)(?:topenisdouble|penisdoublefuck))">>(?:<<(?:anal|vaginal)difficulty>>)?\s*)<<combatPromiscuityLabel 5>>/g,
          to: '$1<<deadwood-reblooms-promiscuity-rating _n>>',
          expected: 8
        }
      ],
      'Widgets Actions Vagina': [
        // 狐化格威岚仍在人型分支，维持双插时也要接受异种癖突破，衣物和认知门槛不变。
        {
          srcmatch: /(<<widget "actionsvaginapenisdoublefuck">>(?:(?!<<\/widget>>)[\s\S])*?)!hasSexStat\("promiscuity", 5\)/,
          to: '$1!(hasSexStat("promiscuity", 5) or maplebirch.get("Breakthroughs").promiscuity.hasAccess($vaginadoubletarget))',
          expected: 1
        },
        // 原版只用 penis === 0 判断空闲，导致没有阴茎的 NPC 也出现骑乘选项，改为同时检查目标有效、阴茎或绑带阳具存在且未被占用。
        {
          src: '<<if $NPCList[$vaginatarget].penis is 0>>',
          to: '<<if maplebirch.get("Breakthroughs").promiscuity.penisAvailable($vaginatarget)>>',
          expected: 1
        }
      ],
      'Widgets Actions Anus': [
        {
          srcmatch: /(<<widget "actionsanuspenisdoublefuck">>(?:(?!<<\/widget>>)[\s\S])*?)!hasSexStat\("promiscuity", 5\)/,
          to: '$1!(hasSexStat("promiscuity", 5) or maplebirch.get("Breakthroughs").promiscuity.hasAccess($anusdoubletarget))',
          expected: 1
        }
      ],
      'Widgets Effects Vagina': [
        // 多目标下拉框在部分控件模式会把索引保存为字符串，骑乘结算前统一转回数字，避免第 3 名及之后的 NPC 在严格比较中丢失目标。
        {
          src: '<<if $vaginaaction is "vaginatopenis">>',
          applyafter: '<<set $vaginatarget to Number($vaginatarget)>>',
          expected: 1
        },
        // 骑乘结算再次核对所选 NPC 的阴茎，并把具名 NPC 传给原版检定，只有满级淫乱特质跳过技能检定。
        {
          srcmatch: /(<<if \$vaginause is 0>>\s*)<<if (\$combatExtended\.reverseRapeStart is 1 or )?combatSkillCheck\("vaginal", \$vaginatarget\)>>/,
          to: '$1<<if $2$Breakthroughs.traits.promiscuity or combatSkillCheck("vaginal", $vaginatarget, $NPCList[$vaginatarget].fullDescription)>>',
          expected: 1
        },
        // 双重动作移到成功分支结算，失败不再获得原版五级或模组六级成长。
        {
          src: '<<set $vaginaaction to 0>><<submission 10>><<vaginalskilluse>><<set $vaginaactiondefault to "vaginatopenisdouble">><<combatPromiscuityStatChange 5>>',
          to: '<<set $vaginaaction to 0>><<submission 10>><<vaginalskilluse>><<set $vaginaactiondefault to "vaginatopenisdouble">>',
          expected: 1
        },
        // PC 主动维持阴道双插时持续按六级动作成长，不再按原版五级结算。
        {
          src: '<<set $vaginaaction to 0>><<submission 20>><<vaginalskilluse>><<set $vaginaactiondefault to "vaginapenisdoublefuck">><<combatPromiscuityStatChange 5>>',
          to: '<<set $vaginaaction to 0>><<submission 20>><<vaginalskilluse>><<set $vaginaactiondefault to "vaginapenisdoublefuck">>',
          expected: 1
        },
        {
          src: '<<if $enemytype is "beast">><<set $NPCList[$vaginadoubletarget].stance to "top">><</if>>',
          applyafter: '<<deadwood-reblooms-promiscuity-settle $vaginadoubletarget>>',
          expected: 1
        },
        {
          srcmatchgroup: /<<set \$NPCList\[_npcB\]\.penis to "vaginadouble">>/g,
          applyafter: '<<deadwood-reblooms-promiscuity-settle $vaginadoubletarget>>',
          expected: 2
        }
      ],
      'Widgets Effects Anus': [
        // 框架注册的 PC 主动骑乘仍执行原版技能检定，满级淫乱特质使其必定成功。
        {
          srcmatch: /<<if (\$combatExtended\.reverseRapeStart is 1 or )?combatSkillCheck\("anal", \$anustarget\)>>/,
          to: '<<if $1$Breakthroughs.traits.promiscuity or combatSkillCheck("anal", $anustarget)>>',
          expected: 1
        },
        // PC 成功跨坐第二根阴茎、形成肛门双插时，将原版五级成长提升为六级成长。
        {
          srcmatch:
            /<<set \$anusaction to 0>><<submission 10>><<analskilluse>><<combatPromiscuityStatChange 5>>(?=\s*<<if (?:\$combatExtended\.reverseRapeStart is 1 or )?combatSkillCheck\("anal", \$anusdoubletarget\)>>)/,
          to: '<<set $anusaction to 0>><<submission 10>><<analskilluse>>',
          expected: 1
        },
        // PC 主动维持肛门双插时持续按六级动作成长，不再按原版五级结算。
        {
          srcmatch: /<<set \$anusaction to 0>><<submission 20>><<analskilluse>><<combatPromiscuityStatChange 5>>(?=\s*\/\* Ensure combined)/,
          to: '<<set $anusaction to 0>><<submission 20>><<analskilluse>>',
          expected: 1
        },
        {
          src: '<<if $enemytype is "beast">><<set $NPCList[$anusdoubletarget].stance to "top">><</if>>',
          applyafter: '<<deadwood-reblooms-promiscuity-settle $anusdoubletarget>>',
          expected: 1
        },
        {
          src: '<<set $NPCList[$anusdoubletarget].penis to "anusdouble">>',
          applyafter: '<<deadwood-reblooms-promiscuity-settle $anusdoubletarget>>',
          expected: 1
        }
      ],
      'Widgets Effects Penis': [
        // NPC 正用阴茎插入 PC 时，其阴部仍可记录肛门受插状态，只占用一个空闲字段，避免覆盖正在进行的动作。
        {
          src: '<<if ($NPCList[$penistarget].vagina is 0 or $NPCList[$penistarget].vagina is "none") and ($NPCList[$penistarget].penis is 0 or $NPCList[$penistarget].penis is "none")>>',
          to: '<<if maplebirch.get("Breakthroughs").promiscuity.anusAvailable($penistarget)>>',
          expected: 1
        },
        {
          src: '<<if $_target.vagina isnot "none">>',
          to: '<<if $_target.vagina is 0>>',
          expected: 1
        },
        // 原版这里是两个独立 if，只替换中间的闭合/开启边界，把它们合成单个二选一分支。
        {
          srcmatch: /<<\/if>>\s*<<if \$_target\.penis isnot "none">>/,
          to: '<<elseif $_target.penis is 0>>',
          expected: 1
        },
        // 两个主动插入入口都紧邻五级成长宏，批量替换这两个局部条件，不匹配整个 widget。
        {
          srcmatchgroup: /(<<combatPromiscuityStatChange 5>>\s*)<<if (\$combatExtended\.reverseRapeStart is 1 or )?combatSkillCheck\("penile", \$penistarget\)>>/g,
          to: '$1<<if $2$Breakthroughs.traits.promiscuity or combatSkillCheck("penile", $penistarget)>>',
          expected: 2
        }
      ]
    }
  });
}
