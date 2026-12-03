import Vows from './Temple/Vows';
export default function RobinTemple(core: typeof maplebirch): void {
  Vows(core);
  const { tool } = core;
  // 罗宾的反应在末段前，两条路线都在此收束到同一个原版出口。
  const vigilLastParagraph = /^[^\r\n]+(?=\r?\n<br><br>\s*<<link \[\[[^|\]\r\n]+\|Temple Vigil 14\]\]>>)/m;

  core.once(':sugarcube', () => {
    const { macro } = tool;
    for (const direction of [1, -1]) {
      for (let amount = 1; amount <= 3; amount++) {
        const name = (direction > 0 ? 'g' : 'l').repeat(amount) + 'conviction';
        macro.create(name, (npc: string) => {
          const label = core.auto(npc) + lanSwitch("'s Faith", '的信仰');
          return macro.statChange(label, direction * amount, direction > 0 ? 'gold' : 'lblue');
        });
      }
    }
  });

  tool.patch.traits.add(
    ...[false, true].map(broken => ({
      title: 'General Traits',
      replace: broken ? /^(?:Broken Promise:|破碎的承诺：)/ : /^(?:Rite of Promise:|承诺仪式：)/,
      name: () => {
        const prefix = broken ? lanSwitch('Broken Promise: ', '破碎的承诺：') : lanSwitch('Rite of Promise: ', '承诺仪式：');
        if (V.Romance?.robin?.temple?.temple_promised === 'Robin') {
          return prefix + (V.templePromised === 'Sydney' ? `<span class='tentacle'>${lanSwitch('As Two, As One', '两者如一')}</span>` : core.auto('Robin'));
        }
        return prefix + core.auto(V.templePromised);
      },
      colour: broken ? 'red' : 'blue',
      has: () => Boolean(V.templePromised || V.Romance?.robin?.temple?.temple_promised === 'Robin') && (broken ? V.player.virginity.temple !== true : V.player.virginity.temple === true),
      text: () =>
        V.Romance?.robin?.temple?.dual_promise
          ? broken
            ? lanSwitch('You have broken your shared vows.', '你打破了彼此的誓言。')
            : lanSwitch('You are bound to two partners. Intimacy with either will not break your vows.', '你已与两人缔结承诺，与他们亲密不会破坏你们的誓言。')
          : broken
            ? lanSwitch('The temple will know.', '神殿的人会知道的。')
            : lanSwitch("You've been bound to another member of the temple. Sex with this person will not break your vows.", '你已经与神殿中另一人缔结承诺，与这个人性交不会破坏你们的誓言。')
    }))
  );

  tool.patch.traits.add({
    title: 'NPC Traits',
    name: () => lanSwitch('Confounded Vow', '混乱誓约'),
    colour: 'wraith',
    has: () => V.Romance?.robin?.temple?.dual_promise === true,
    text: () => lanSwitch('Inside becomes outside. Betrayal, or belonging? Promise partners +1.', '表里相易，内外相别，此是背叛，还是同在？承诺对象 +1。')
  });

  tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-robin-temple-hospital-followup', passage: 'Hospital front' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-reminder', passage: 'Temple' },
    { widget: 'deadwood-reblooms-secret-day-link', passage: 'Temple' },
    // widget 要求正常房屋菜单的街道出口，贝利堵门时没有这个入口。
    { widget: 'deadwood-reblooms-robin-temple-home-link', passage: 'Deadwood Reblooms Property Home' },
    // 结果补充放在原版选择前，试炼中的反应在正文对应位置注入。
    { widget: 'deadwood-reblooms-robin-temple-vigil-bell', passage: 'Temple Vigil 9' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-pyre', passage: 'Temple Vigil 10' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-failed', passage: 'Temple Vigil Refuse 2' },
    { widget: 'deadwood-reblooms-robin-temple-vigil-failure', passage: ['Temple Vigil End', 'Temple Vigil End Sydney'] },
    { widget: 'deadwood-reblooms-robin-temple-vigil-return', passage: ['Temple Vigil Refuse 2', 'Temple Vigil 15', 'Temple Vigil 15 Sydney', 'Temple Vigil End 2', 'Temple Vigil End Sydney 2'] }
  );
  tool.addTo(
    'CustomLinkZone',
    { widget: [1, 'deadwood-reblooms-robin-temple-cleaning-link "garden"'], passage: 'Temple Garden' },
    // 从末尾定位拒绝选项，悉尼的牵手选择出现时不改变插入位置。
    { widget: [-1, 'deadwood-reblooms-robin-temple-vigil-options 8'], passage: 'Temple Vigil 10' },
    { widget: [-1, 'deadwood-reblooms-robin-temple-vigil-options'], passage: 'Temple Vigil Refuse' }
  );

  tool.inject({
    locationPassage: {
      Temple: [
        // 原版先过一小时再进入弥撒正文，入场时记录同场者，跨过 13:00 也不丢失本场叙事。
        {
          srcmatchgroup: /\|Temple Mass(?: Angel| Fallen Angel| Demon)?\]\]>>/g,
          applyafter: '<<deadwood-reblooms-robin-temple-mass-record>>',
          expected: 4
        },
        // 两人的描述与各自入口相邻，罗宾留在普通大厅的人物区，不依赖链接数量定位。
        {
          src: '<<if C.npc.Sydney.init is 1 and $exposed lte 0>>',
          applybefore: '<<deadwood-reblooms-robin-temple-hall-link>>\n\t',
          expected: 1
        },
        // 共同月检延期时让大厅照常开放，两个计时器留到实际检查。
        {
          src: '<<elseif $temple_chastity_timer lte 0',
          to: "<<elseif maplebirch.get('Romance')?.robin.temple?.examinationDue>><<deadwood-reblooms-robin-temple-examination>>\n<<elseif $temple_chastity_timer lte 0 and !maplebirch.get('Romance')?.robin.temple?.examinationPending",
          expected: 1
        }
      ],
      ...Object.fromEntries(
        ['Temple Mass', 'Temple Mass Angel', 'Temple Mass Fallen Angel', 'Temple Mass Demon'].map(passage => [
          passage,
          [
            {
              // 追加在原版弥撒与悉尼互动之后，继续链接保留原样。
              srcmatch: /<<endevent>>(?=\s*<<link \[\[[^\n]+\|Temple\]\]>>)/,
              applybefore: '<<deadwood-reblooms-robin-temple-mass-presence>>\n',
              expected: 1
            }
          ]
        ])
      ),
      'Temple Quarters': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-robin-temple-links>>', expected: 1 }],
      'Sydney Temple Pure': [
        // 神殿不主持第二份誓约，亵渎仪式独立结算。
        {
          src: '<<if !_sydneyStatus.includes("pure")>>',
          to: '<<if $Romance?.robin?.temple?.temple_promised is "Robin">><<deadwood-reblooms-robin-temple-promise-blocked>><<sydneyOptions>><<elseif !_sydneyStatus.includes("pure")>>',
          expected: 1
        }
      ],
      'Adult Shop Approach Sydney': [
        // 普通交谈已有返回。散场或赶演出时补上缺少的店内出口。
        {
          srcmatch: /(<<sydneyOptions>>)(?:\s*<<link \[\[[^|\]\r\n]+\|Adult Shop\]\]>><<\/link>>)?(?=\s*$)/,
          to: '$1\n<<if _sydney_location is "home" or (_sydney_location is "englishPlay" and $englishPlayRoles.Player isnot "none")>><<getouticon>><<lanLink ["Back", "返回"] "Adult Shop">><<endevent>><<set $eventskip to 1>><</lanLink>><br><</if>>',
          expected: 1
        }
      ],
      'Lake Shore': [
        {
          // 正常离开分支内，不能在原版危险事件发生时另开出行入口。
          src: '<<foresticon>>',
          applybefore: '<<deadwood-reblooms-secret-promise-lake>>',
          expected: 1
        }
      ],
      "Robin's Room Entrance": [
        {
          src: '<<elseif _robin_location is "school">>',
          applybefore: '<<elseif _robin_location is "temple">><<deadwood-reblooms-robin-temple-room-note>>\n',
          expected: 1
        }
      ],
      'Temple Vigil': [
        {
          src: '<<effects>>',
          applyafter: '<<deadwood-reblooms-robin-temple-vigil-init>>',
          expected: 1
        }
      ],
      'Temple Vigil 3': [{ src: '<<stress 2>><<gstress>>', applyafter: '<<deadwood-reblooms-robin-temple-vigil-arrival>>', expected: 1 }],
      'Temple Vigil 7': [
        {
          src: "<<if (currentSkillValue('willpower') / 10) gte ($pain + random(0, 10))>>",
          applybefore: '<<deadwood-reblooms-robin-temple-vigil-cold>>',
          expected: 1
        }
      ],
      'Temple Vigil 8': [
        { src: '<<stress 6>><<trauma 6>><<gstress>><<gtrauma>>', applyafter: '<<deadwood-reblooms-robin-temple-vigil-whisper>>', expected: 1 },
        {
          srcmatch: /The four of you|你们四人/,
          to: '<<deadwood-reblooms-robin-temple-vigil-group>>',
          expected: 1
        },
        {
          srcmatch: /, and Sydney,|还有悉尼/,
          to: '<<deadwood-reblooms-robin-temple-vigil-companions>>',
          expected: 1
        }
      ],
      'Temple Vigil 11': [
        {
          src: '<<set $player.bodyTemperature to $player.bodyTemperature + 1>>',
          applyafter: '<<deadwood-reblooms-robin-temple-vigil-hand>>',
          expected: 1
        },
        // 罗宾牵手沿用原版悉尼的 -10 疼痛判定修正。
        {
          src: '($pain + random(0, 10))',
          to: '(($pain - ($Romance?.robin?.temple?.vigil_with_robin ? 10 : 0)) + random(0, 10))',
          expected: 1
        }
      ],
      'Temple Vigil 12': [
        // 罗宾若已被抬走，后面的搀扶仍只写原版的悉尼。
        {
          src: '<<if $phase is 2>>',
          to: '<<deadwood-reblooms-robin-temple-vigil-fire-result>><<if $phase is 2 and $Romance?.robin?.temple?.vigil_with_robin>><<deadwood-reblooms-robin-temple-vigil-carry>><br><br><<elseif $phase is 2>>',
          expected: 1
        }
      ],
      'Temple Vigil 14': [
        // 在同一条件链中增加罗宾结局，不再跨正文寻找最后一个 </if>。
        {
          src: '<<if $phase is 2>>',
          to: '<<if $Romance?.robin?.temple?.vigil_attending and $Romance?.robin?.temple?.vigil_with_robin>><<deadwood-reblooms-robin-temple-vigil-success>><<elseif $phase is 2>>',
          expected: 1
        },
        {
          srcmatchgroup: /<<set \$temple_rank to "monk">>/g,
          applyafter: '<<deadwood-reblooms-robin-temple-vigil-result>>',
          expected: 2
        }
      ],
      'Temple Vigil Focus': [{ srcmatch: vigilLastParagraph, applybefore: '<<deadwood-reblooms-robin-temple-vigil-focus>>', expected: 1 }],
      'Temple Vigil Yield': [{ srcmatch: vigilLastParagraph, applybefore: '<<deadwood-reblooms-robin-temple-vigil-yield>>', expected: 1 }],
      'Temple Confess': [
        // 在怨灵清空事件池之前添加罗宾告解事件。
        {
          src: '<<if _wraithConfess>>',
          applybefore: '<<deadwood-reblooms-robin-temple-confession-event>>\n',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      // 原版备忘与共同检查使用同一显示日期，不改动各自的月检计时。
      'Widgets Journal': [
        { src: '<<if $temple_chastity_timer lte 0>>', applybefore: '<<deadwood-reblooms-robin-temple-examination-days>>', expected: 1 },
        { srcmatch: /\$temple_chastity_timer/g, to: '_templeExamDays', expected: 3 }
      ],
      'Widgets Temple': [
        {
          // 只添加 Robin 分支，PC、Sydney 与 dark 分支保留原版。
          src: '<<widget "temple_title">><<silently>>\n\t<<if _args[0] is "Sydney">>',
          to: '<<widget "temple_title">><<silently>>\n\t<<if _args[0] is "Robin">>\n\t\t<<deadwood-reblooms-robin-temple-title>>\n\t<<elseif _args[0] is "Sydney">>',
          expected: 1
        },
        {
          src: '<<widget "temple_Title">><<silently>>\n\t<<if _args[0] is "Sydney">>',
          to: '<<widget "temple_Title">><<silently>>\n\t<<if _args[0] is "Robin">>\n\t\t<<temple_title "Robin">><<capitalise>>\n\t<<elseif _args[0] is "Sydney">>',
          expected: 1
        }
      ],
      'Widgets speech-Robin': [
        {
          src: '<<speechPool "Robin">>',
          applyafter: '\n\t\t<<deadwood-reblooms-robin-chastity-speech>>',
          expected: 1
        }
      ],
      'Widgets Ejaculation-ROBIN': [
        ['$NPCList[_nn].vagina is "vagina"', 'vagina', 'deadwood-reblooms-robin-chastity-ejac-trib'],
        ['$NPCList[_nn].vagina is "otheranusfrot" or $NPCList[_nn].vagina is "otheranusentrance"', 'anus', 'deadwood-reblooms-robin-chastity-ejac-otheranus'],
        ['$NPCList[_nn].vagina is "frot"', 'vagina', 'deadwood-reblooms-robin-chastity-ejac-frot'],
        ['$NPCList[_nn].penis is "vaginaentrance"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "vagina"'],
        ['$NPCList[_nn].penis is "vaginaimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "vagina"'],
        ['$NPCList[_nn].penis is "cheeks"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "cheeks"'],
        ['$NPCList[_nn].penis is "anusentrance"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "anus"'],
        ['$NPCList[_nn].penis is "anusimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "anus"'],
        [
          '$NPCList[_nn].penis is "otheranusfrot" or $NPCList[_nn].penis is "otheranusentrance" or $NPCList[_nn].penis is "otheranusimminent"',
          'penis',
          'deadwood-reblooms-robin-chastity-ejac-blocked "anus"'
        ],
        ['$NPCList[_nn].penis is "penis"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-blocked "penis"'],
        ['$NPCList[_nn].penis is "penisentrance" or $NPCList[_nn].penis is "penisimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-penis'],
        ['$NPCList[_nn].penis is "mouthentrance"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-mouth'],
        ['$NPCList[_nn].penis is "mouthimminent"', 'penis', 'deadwood-reblooms-robin-chastity-ejac-mouth']
      ].map(([condition, part, widget]) => ({
        src: `<<elseif ${condition}>>`,
        applybefore: `<<elseif (${condition}) and $NPCList[_nn].chastity.${part}.includes("${part === 'anus' ? 'shield' : 'chastity'}")>><<${widget}>>\n`,
        expected: 1
      })),
      'Widgets Robin': [
        {
          src: '<<robinbully>>',
          applybefore: '<<deadwood-reblooms-robin-temple-room-link>><<deadwood-reblooms-secret-promise-talk "Robin">>\n\t\t',
          expected: 1
        }
      ],
      'Widgets Sydney': [
        {
          // 普通会面统一接入，日程已计算。不接入 sydneyOptionsLeave 等离开分支。
          srcmatch: /<<widget ["']sydneyOptions["']>>\s*<<sydneySchedule>>/,
          applyafter: '<<deadwood-reblooms-secret-promise-talk "Sydney">>',
          expected: 1
        }
      ],
      Widgets: [
        // 原版变身判定也要识别独立誓约，避免和罗宾相处时误判为违誓。
        {
          src: '$templePromised isnot $NPCList[$vaginatarget].fullDescription',
          applyafter: ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and $NPCList[$vaginatarget].fullDescription is "Robin")',
          expected: 1
        },
        {
          src: '$templePromised isnot $NPCList[$penistarget].fullDescription',
          applyafter: ' and !($Romance?.robin?.temple?.temple_promised is "Robin" and $NPCList[$penistarget].fullDescription is "Robin")',
          expected: 1
        },
        // 只扩展原版伴侣条件，继续使用原版的结果提示。
        {
          src: '$templePromised is _args[0]',
          applyafter: ' or ($Romance?.robin?.temple?.temple_promised is "Robin" and _args[0] is "Robin")',
          expected: 1
        }
      ]
    }
  });
}
