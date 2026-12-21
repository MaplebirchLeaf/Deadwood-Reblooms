export default function (maplebirch: typeof window.maplebirch) {
  // 原版 effects 尚未覆盖增长到 7、缩回 6，在正文前提示并消费对应消息。
  maplebirch.dynamic.State.add('gate', 'deadwood-reblooms-size-seven-change', {
    cond: () => !!V.effectsmessage && !V.statFreeze && !V.silenceNotifications && (V.penisgrowthmessage === 7 || V.penisshrinkmessage === 6),
    output: 'deadwood-reblooms-size-seven-change'
  });

  maplebirch.once(':storyinit', () => {
    const label = () => {
      setup.penisSizes[7] = lanSwitch('gargantuan', '骇人');
    };
    label();
    maplebirch.on(':language', label);
  });
  maplebirch.on(':variable', source => {
    if (source === 'gameStartOnly') V.penissizemax = 7;
  });

  // 第五档沿用框架的描述缓存，手动指定的描述仍由原版保留。
  const { prototype } = maplebirch.npc.NamedNPC;
  const { describeBody } = prototype;
  prototype.describeBody = function () {
    if (this.penissize === 5) {
      const { language } = maplebirch.services.translator;
      this.descCache[`penis_${language}_5`] ||= (language === 'CN' ? ['骇人肉棒', '慑人肉棒', '可怖肉棒'] : ['gargantuan penis', 'intimidating penis', 'terrifying penis']).either()!;
    }
    describeBody.call(this);
  };

  maplebirch.char.use(
    'pre',
    options => {
      if (V.player?.penissize !== 7 || options.mannequin || !options.penis) return;
      options.penis = options.penis.replace(/-6$/, '-7');
      if (V.worn.genitals.name === 'chastity parasite' && options.penis_parasite?.includes('ear-slime')) {
        options.ear_slime_size = 3;
        options.penis_parasite = 'ear-slime-3';
      }
    },
    'main'
  );

  // NPC 第 5 档复用侧栏第 7 档图片，只修改本次渲染参数。
  maplebirch.char.use(
    'pre',
    (options, model) => {
      const sidebar = V.options.maplebirch.npcsidebar;
      const enabled = sidebar.model && (model?.name === 'main' ? sidebar.show : sidebar.pet?.enabled);
      for (const slot of ['nnpc', 'previous'] as const) {
        const nnpc = options.maplebirch?.[slot];
        if (!nnpc) continue;
        if (!enabled || !nnpc.show || !nnpc.model || !V.npc?.includes(nnpc.name) || (slot === 'previous' && !sidebar.second_model)) {
          nnpc.penis = false;
          nnpc.penis_size = 0;
          continue;
        }
        if (!nnpc.penis || Math.round(nnpc.bodydata?.penissize ?? 1) !== 5) continue;
        nnpc.penis_size = 7;
        nnpc.penis = nnpc.penis.replace(/-6$/, '-7');
      }
    },
    ['main', 'npc-pet-nnpc', 'npc-pet-previous']
  );

  // 原版近景的贞操锁寄生虫只提供 0–6 号素材，这里仅调整图片索引。
  maplebirch.char.use(
    'pre',
    options => {
      if (V.player?.penissize !== 7) return;
      if (options.chastity === 'chastity-parasite-7') options.chastity = 'chastity-parasite-6';
      if (options.penis?.size === 'chastity-parasite-7') options.penis.size = 'chastity-parasite-6';
    },
    ['combatClosePenis', 'combatCloseVagina']
  );

  maplebirch.char.use(
    'pre',
    options => {
      const penis = options.penis;
      if (!options.showPcPenis || options.npcDouble || penis?.doublePen || penis?.base !== 'sex') return;
      if (!['machine', 'tentacle'].includes(penis.penetratedType) && window.playerPenisSize() >= 6) penis.size = 6;
    },
    'combatXrayPenis'
  );
  maplebirch.char.use(
    'pre',
    (options, model) => {
      const penetrator = options[model?.name === 'combatXrayVagina' ? 'vagina' : 'anus'];
      if (!options.showNpcPenis || !penetrator?.show || penetrator.doublePen || penetrator.base !== 'sex') return;
      if (V.NPCList?.[penetrator.npc]?.penissize !== 5) return;
      if (['human', 'plant'].includes(penetrator.npcType) && ['penis', 'strapon', 'tentacle'].includes(penetrator.penetratorSprite)) penetrator.size = 6;
    },
    ['combatXrayVagina', 'combatXrayArse']
  );

  // 只补原版没有命中的分支。已写明 case 的尺寸始终由原版处理。
  for (const [widget, expression, reaction] of [
    ['audiencecamera', '$player.penissize', 'audience'],
    ['combatspeech', 'Math.clamp($player.penissize, 0, 7)', 'speech'],
    ['TrashComparePlayerPenisReact', '$player.penissize', 'trash']
  ]) {
    maplebirch.tool.wrap(widget, {
      when: ({ name, args }) => name === 'switch' && args.raw.trim() === expression,
      fallback: () => (V.player.penissize === 7 ? `<<deadwood-reblooms-size-seven-${reaction}>>` : undefined)
    });
  }
  maplebirch.tool.wrap('effectsman', {
    when: ({ name, args }) => name === 'switch' && args.raw.trim() === '$NPCList[$mouthtarget].penissize',
    fallback: () => (V.NPCList[V.mouthtarget].penissize === 5 ? '<<deadwood-reblooms-npc-size-five-swallow>>' : undefined)
  });

  const clamp = { src: 'Math.clamp($player.penissize, 0, 6)', to: 'Math.clamp($player.penissize, 0, 7)', expected: 1 };
  const size = /<<switch \$player\.penissize>>\s*(?=<<case 6>>)/g;
  // 用尺寸分支作锚点，保留原文并避免依赖英文句子。
  const scene = /(<<switch \$player\.penissize>>(?:(?!<<\/switch>>)[\s\S])*?)(<<case 6>>)/;
  const remaining = /(<<switch \$player\.penissize>>(?:(?!<<case 7>>|<<\/switch>>)[\s\S])*?)(<<case 6>>)/g;
  const widgetPassage: typeof maplebirch.tool.zone.widgetPassage = {
    // 触及高度沿用原版最大档，保留实际尺寸供独立名称描述读取。
    'Widgets Masturbation': [{ srcmatchgroup: /(\[(?:\d+,)*\d+\])\[\$player\.penissize\]/g, to: '$1[Math.min($player.penissize, 6)]', expected: 2 }],
    'Widgets Clamp': [clamp],
    // 6→7 需要更长的积累区间，末尾钳制和统计百分比使用相同边界。
    'Widgets physicalAdjustments': [
      clamp,
      {
        src: '$penisgrowthtimer lte 0 and $player.penissize lt',
        to: '$penisgrowthtimer lte ($player.penissize is 6 ? -1400 : 0) and $player.penissize lt',
        expected: 1
      },
      {
        srcmatchgroup: /(<<set \$player\.penissize \+= 1>>\s*<<set \$penisgrowthtimer \+= )700/,
        to: '$1($player.penissize is 7 ? 2100 : 700)',
        expected: 1
      },
      {
        src: '$penisgrowthtimer gte 1000 and $player.penissize gt 2',
        to: '$penisgrowthtimer gte ($player.penissize is 7 ? 2400 : 1000) and $player.penissize gt 2 and ($player.penissize isnot 7 or $penissizemin lt 7)',
        expected: 1
      },
      {
        srcmatchgroup: /(<<set \$player\.penissize -= 1>>\s*<<set \$penisgrowthtimer -= )700/,
        to: '$1($player.penissize is 6 ? 2100 : 700)',
        expected: 1
      },
      {
        src: 'Math.clamp($penisgrowthtimer, -400, 1500)',
        to: 'Math.clamp($penisgrowthtimer, $player.penissize is 6 ? -1400 : -400, $player.penissize is 7 ? 2400 : 1500)',
        expected: 1
      }
    ],
    Statistics: [
      { src: '<<set $_penisGrowthMin to 0>>', to: '<<set $_penisGrowthMin to ($player.penissize is 6 ? -1400 : 0)>>', expected: 1 },
      { src: '<<set $_penisGrowthMax to 1000>>', to: '<<set $_penisGrowthMax to ($player.penissize is 7 ? 2400 : 1000)>>', expected: 1 }
    ],
    'Widgets Text': [
      { srcmatch: /<<case 6>><<set _text_output to "[^"\n]+">>/, applybefore: '<<case 7>><<set _text_output to setup.penisSizes[7]>>', expected: 1 },
      {
        src: '<<switch $ballssize>>',
        applyafter: '<<case 7>><<set _text_output to maplebirch.get("DeadwoodReblooms").random.pick([lanSwitch("enormous", "硕大"), lanSwitch("weighty", "沉重"), lanSwitch("bulky", "厚实")])>>\n\t\t',
        expected: 1
      }
    ],
    'Widgets Settings': [
      {
        srcmatch: /<<set _penisNames to \[[^\]\n]+\]>>/g,
        applyafter: '<<set _penisNames[5] to setup.penisSizes[7].toUpperFirst()>>',
        expected: 3
      }
    ],
    'Body Comment Random Flavour Text Widgets': [
      { src: '$player.penissize is 6', to: '$player.penissize gte 6', expected: 1 },
      {
        src: '<<set _possibilities to _big_penis_all>>',
        applyafter: '<<if $player.penissize is 7 and !playerHasStrapon() and !playerChastity("penis")>><<deadwood-reblooms-size-seven-remarks>><</if>>',
        expected: 1
      }
    ],
    'Widgets Speech': [clamp],
    // 原版已有 case 4 5 的地方直接沿用。其余分支按本次动作读取场景，不依赖出现次序。
    'Widgets Combat Man-Combat': [
      {
        srcmatch: /<<switch \$NPCList\[_n\]\.penissize>>(?=\s*<<case (?:3 )?4>>)/g,
        applyafter: '<<case 5>><<deadwood-reblooms-npc-size-five-combat _n _dap>>',
        expected: 11
      }
    ],
    'Widgets Ejaculation': [
      {
        srcmatch: /<<switch \$NPCList\[_npcSlot\]\.penissize>>(?=\s*<<case 4>>)/g,
        applyafter: '<<case 5>><<deadwood-reblooms-npc-size-five-ejaculation _npcSlot>>',
        expected: 9
      }
    ],
    'Widgets Ejaculation-GWYLAN': [{ srcmatch: size, applyafter: '<<case 7>><<deadwood-reblooms-size-seven-gwylan-ejaculation>>', expected: 2 }],
    'Widgets speech-GWYLAN': [{ srcmatch: size, applyafter: '<<case 7>><<deadwood-reblooms-size-seven-gwylan-speech>>', expected: 1 }]
  };
  const locationPassage: typeof maplebirch.tool.zone.locationPassage = {
    // 无 g 的 srcmatch 只改第一个尺寸分支，后续分支沿用原版大尺寸正文。
    'Gwylan Ritual Sex Gwylan Riding': [
      { srcmatch: scene, to: '$1<<case 7>><<bodyliquid "penis" "goo">><<deadwood-reblooms-size-seven-riding>>$2', expected: 2 },
      { srcmatchgroup: remaining, to: '$1<<case 6 7>>', expected: 1 }
    ],
    'Gwylan Ritual Sex Gwylan Doggy': [
      { srcmatch: scene, to: '$1<<case 7>><<deadwood-reblooms-size-seven-doggy>>$2', expected: 2 },
      { srcmatchgroup: remaining, to: '$1<<case 6 7>>', expected: 1 }
    ],
    'Gwylan Ritual Sex Gwylan Riding Nopen': [{ srcmatchgroup: scene, to: '$1<<case 7>><<deadwood-reblooms-size-seven-grind>>$2', expected: 1 }],
    'Gwylan Ritual Inspect': [{ srcmatchgroup: remaining, to: '$1<<case 6 7>>', expected: 1 }],
    'School Infirmary Robin CD Penetrate': [{ srcmatchgroup: scene, to: '$1<<case 7>><<deadwood-reblooms-size-seven-robin>>$2', expected: 1 }],
    'Livestock Penis': [
      { srcmatch: scene, to: '$1<<case 6 7>>', expected: 2 },
      { srcmatchgroup: remaining, to: '$1<<case 7>><<deadwood-reblooms-size-seven-livestock>>$2', expected: 1 }
    ],
    'Livestock Job Harper 3 Obey': [{ srcmatchgroup: remaining, to: '$1<<case 6 7>>', expected: 1 }]
  };

  // 保留原版大尺寸台词与触发条件，这里只让第 7 档进入已有分支。
  const large = { srcmatchgroup: /\$player\.penissize is 6\b/g, to: '$player.penissize gte 6' };
  for (const [passage, expected] of [
    ['Widgets speech-Whitney', 2],
    ['Widgets Home Events', 1],
    ['Widgets Changing Room', 2],
    ['Widgets School Events', 1],
    ['Widgets Events Swimming', 1]
  ] as const)
    widgetPassage[passage] = [{ ...large, expected }];

  for (const [passage, expected] of [
    ['Bath', 1],
    ['Bath Ask', 1],
    ['Farm Shower', 2],
    ['Swimming Lesson Naked Backstroke', 1],
    ['Avery Office Warming Paperwork 3', 4]
  ] as const)
    locationPassage[passage] = [{ ...large, expected }];

  maplebirch.tool.inject({ widgetPassage, locationPassage });
}
