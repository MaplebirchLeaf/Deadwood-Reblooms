import { targetName, text } from './Labels';
interface PenetratorVisual {
  sprite: string;
  size: number;
  filter: unknown;
  condom: boolean;
  condomFilter: unknown;
  tintStrapon: boolean;
}

const doubleSize = (size: number) => Math.clamp(size || 2, 2, 4);

export default function (maplebirch: typeof window.maplebirch) {
  const { doublePenetration } = maplebirch.get('Breakthroughs')!.promiscuity;
  maplebirch.tool.macro.before('effectsman', () => doublePenetration.update(), ':storyinit');
  maplebirch.tool.macro.before('endcombat', () => doublePenetration.clear(), ':storyinit');
  const native = () => (Renderer.CanvasModels as Record<string, CanvasModelOptions>).combatXrayPenis.layers;
  const playerVisual = (options: any): PenetratorVisual => {
    const [filter] = native().playerPenis.filtersfn!(options) as string[];
    const parasite = options.penis.type === 'parasite';
    return {
      sprite: parasite ? 'tentacle' : options.penis.playerSprite,
      size: doubleSize(options.penis.size),
      filter: options.filters[filter],
      condom: !!options.penis.condom?.worn,
      condomFilter: options.filters.playerCondom,
      tintStrapon: false
    };
  };

  const partnerVisual = (npc: number): PenetratorVisual => {
    const filters: Record<string, unknown> = {};
    const partner = window.XrayCombatMapper.mapXrayHumanPenis('npc', 'penis', { penis: { npc, doublePen: true }, filters });
    return {
      sprite: partner.penetratorSprite,
      size: doubleSize(partner.size),
      filter: filters.penisPenetrator,
      condom: wearingCondom(npc),
      condomFilter: filters.penisCondom,
      tintStrapon: !!partner.npcStrapon
    };
  };

  const canUsePleasure = () => {
    const trait = V.Breakthroughs.traits.promiscuity;
    const stat = V.enemytype === 'man' ? 'promiscuity' : 'deviancy';
    return trait || (V.consensual === 1 && (V.promiscuityIgnore || (V.awareness >= 300 && window.hasSexStat(stat, 5))) && window.currentSkillValue('penileskill') >= 800);
  };

  const legLockAllowed = () => {
    const stat = V.enemytype === 'man' ? 'promiscuity' : 'deviancy';
    return V.Breakthroughs.traits.promiscuity || V.promiscuityIgnore || window.hasSexStat(stat, 6);
  };
  const doublePenetratorNames = () => {
    const names = doublePenetration.playerPenetrators().map(targetName);
    if (names.length < 2) return { names: names[0] || '' };
    return { names: lanSwitch(`${names.slice(0, -1).join(', ')} and ${names.at(-1)}`, names.join('、')) };
  };
  const canStartLegLock = (orifice: 'vagina' | 'anus') => {
    const penetrators = doublePenetration.playerPenetrators(orifice);
    return V.combat === 1 && T.feetOptions === 'free' && V.leglocktarget == null && V.feetuse === 0 && legLockAllowed() && penetrators.length >= 2 && penetrators.includes(V.feettarget);
  };
  const canContinueLegLock = () => V.combat === 1 && V.feetuse === 'legLock' && V.Breakthroughs.promiscuity.leg_lock.length > 0;

  // PC 双插期间的主动动作由框架注册到原版动作表，并接入对应效果宏。
  maplebirch.combat.actions.reg(
    {
      id: 'NPCDouble-pleasure',
      actionType: 'penisaction',
      cond: () => V.combat === 1 && doublePenetration.visible && canUsePleasure(),
      display: () => text('doublePenetration:action:pleasure'),
      value: () => 'NPCDoublePleasure',
      color: 'sub',
      difficulty: '<<combatPromiscuityLabel 5>> <<combatAwarenessLabel 4>>',
      order: 2,
      effect: '<<deadwood-reblooms-double-pleasure>>'
    },
    {
      id: 'NPCDouble-leg-lock-vagina',
      actionType: 'feetaction',
      cond: () => canStartLegLock('vagina'),
      display: () => text('doublePenetration:action:legLockVagina', doublePenetratorNames()),
      value: () => 'NPCDoubleLegLockVagina',
      color: 'brat',
      difficulty: '<<thighdifficulty>> <<combatPromiscuityLabel 6>>',
      effect: '<<deadwood-reblooms-double-leglock "NPCDoubleLegLockVagina">>'
    },
    {
      id: 'NPCDouble-leg-lock-anus',
      actionType: 'feetaction',
      cond: () => canStartLegLock('anus'),
      display: () => text('doublePenetration:action:legLockAnus', doublePenetratorNames()),
      value: () => 'NPCDoubleLegLockAnus',
      color: 'brat',
      difficulty: '<<thighdifficulty>> <<combatPromiscuityLabel 6>>',
      effect: '<<deadwood-reblooms-double-leglock "NPCDoubleLegLockAnus">>'
    },
    {
      id: 'NPCDouble-leg-lock-keep',
      actionType: 'feetaction',
      cond: canContinueLegLock,
      display: () => text(V.position === 'missionary' ? 'doublePenetration:action:legLockKeepMissionary' : 'doublePenetration:action:legLockKeepRear'),
      value: () => 'NPCDoubleLegLockKeep',
      color: 'brat',
      difficulty: '<<if _feetOptions isnot "orgasmLegLock">><<thighdifficulty>><</if>> <<combatPromiscuityLabel 6>>',
      effect: '<<deadwood-reblooms-double-leglock "NPCDoubleLegLockKeep">>'
    },
    {
      id: 'NPCDouble-leg-lock-release',
      actionType: 'feetaction',
      cond: canContinueLegLock,
      display: () => text(V.position === 'missionary' ? 'doublePenetration:action:legLockReleaseMissionary' : 'doublePenetration:action:legLockReleaseRear'),
      value: () => 'NPCDoubleLegLockRelease',
      color: 'white',
      effect: '<<deadwood-reblooms-double-leglock "NPCDoubleLegLockRelease">>'
    }
  );

  // 多目标锁腿时移除原版单目标开始、持续和释放动作，避免两套状态分叉。
  maplebirch.combat.actions.modify(
    {
      id: 'NPCDouble-hide-single-leg-lock-start',
      actionType: 'feetaction',
      value: 'legLock',
      cond: () => doublePenetration.playerPenetrators().length < 2
    },
    {
      id: 'NPCDouble-hide-single-leg-lock-keep',
      actionType: 'feetaction',
      value: 'legLocked',
      cond: () => !canContinueLegLock()
    },
    {
      id: 'NPCDouble-hide-single-leg-lock-release',
      actionType: 'feetaction',
      value: 'legRelease',
      cond: () => !canContinueLegLock()
    }
  );

  maplebirch.char.use(
    'pre',
    options => {
      delete options.npcDouble;
      const pair = doublePenetration.visible ? V.Breakthroughs.promiscuity.double_penetration : null;
      if (!pair) return;

      // 扩展条件创建画布时，原版可能尚未填写玩家阴茎的尺寸、精灵与过滤器。
      if (!options.showPcPenis) window.XrayCombatMapper.mapXrayPlayerPenis(options, options.penis);
      const player = playerVisual(options);
      const partner = partnerVisual(pair.partner);
      const [primary, secondary] = partner.size > player.size ? [partner, player] : [player, partner];
      const orifice = pair.orifice === 'anus' ? 'anal' : 'vaginal';
      options.npcDouble = { orifice, primary, secondary };
      // 原版先生成单插选项，这里把 NPC 目标双插明确映射为阴茎 X-ray，并保证对应画布图层可见。
      options.showPcPenis = true;
      options.showNpcVagina = orifice === 'vaginal';
      options.showNpcArse = orifice === 'anal';
      options.penis = {
        ...options.penis,
        penetrated: orifice,
        doublePen: true,
        playerSprite: primary.sprite,
        size: primary.size,
        condom: { ...options.penis.condom, worn: primary.condom }
      };
      options.filters.npcDoublePrimary = primary.filter;
      options.filters.npcDoubleSecondary = secondary.filter;
      options.filters.playerCondom = primary.condomFilter;
      options.filters.npcDoubleSecondaryCondom = secondary.condomFilter;
    },
    'combatXrayPenis'
  );

  // 主图层沿用原版选图，仅扩展双人底图、滤镜和第二层。
  maplebirch.char.use(
    {
      base: {
        srcfn(options: any) {
          const data = options.npcDouble;
          if (data) return `${options.src}${data.orifice}/sex-size${data.primary.size}-dp${data.secondary.size}.png`;
          return native().base.srcfn!.call(this, options);
        }
      },
      playerPenis: {
        filtersfn(options: any) {
          if (options.npcDouble) return ['npcDoublePrimary'];
          return native().playerPenis.filtersfn!.call(this, options);
        },
        desaturatefn: (options: any) => !!options.npcDouble?.primary.tintStrapon,
        brightnessfn: (options: any) => (options.npcDouble?.primary.tintStrapon ? -0.25 : 0)
      },
      npcDoubleSecondary: {
        srcfn: (options: any) => {
          const data = options.npcDouble;
          if (!data) return '';
          return `${options.src}${data.orifice}/${data.secondary.sprite}-size${data.secondary.size}-dp.png`;
        },
        showfn: (options: any) => !!options.npcDouble,
        animationfn: (options: any) => options.animKeyPenis,
        filters: ['npcDoubleSecondary'],
        desaturatefn: (options: any) => !!options.npcDouble?.secondary.tintStrapon,
        brightnessfn: (options: any) => (options.npcDouble?.secondary.tintStrapon ? -0.25 : 0),
        zfn: () => (window.CombatRenderer as CombatRenderer).indices.xrayPenetrator2
      },
      npcDoubleSecondaryCondom: {
        srcfn: (options: any) => {
          const data = options.npcDouble;
          if (!data) return '';
          return `${options.src}${data.orifice}/tentacle-size${data.secondary.size}-dp.png`;
        },
        showfn: (options: any) => !!options.npcDouble?.secondary.condom,
        animationfn: (options: any) => options.animKeyPenis,
        filters: ['npcDoubleSecondaryCondom'],
        alpha: 0.4,
        zfn: () => (window.CombatRenderer as CombatRenderer).indices.xrayCondom2
      },
      playerCum: {
        srcfn(options: any) {
          const src = native().playerCum.srcfn!.call(this, options) as string;
          return options.npcDouble?.orifice === 'vaginal' ? src.replace('-cum', '-dp-cum') : src;
        }
      }
    },
    'combatXrayPenis'
  );

  maplebirch.tool.inject({
    widgetPassage: {
      'Combat Demo Widgets': [
        // NPC 目标双插也要创建阴茎 X-ray 画布，画布内部仍由 combatXrayPenis 的框架图层负责。
        {
          src: '<<if XrayCombatMapper.isPcBlowjobVisible()',
          applyafter: ' or maplebirch.get("Breakthroughs").promiscuity.doublePenetration.visible',
          expected: 1
        },
        // 双插使用独立缓存槽，保证原版模型的底图和两根阴茎图层同时按扩展配置创建。
        {
          src: '<<selectmodel "combatXrayPenis" "divXrayPenis">>',
          to: '<<selectmodel "combatXrayPenis" `maplebirch.get("Breakthroughs").promiscuity.doublePenetration.visible ? "divXrayPenisDouble" : "divXrayPenis"`>>',
          expected: 1
        }
      ],
      'Widgets Actions Generation': [
        // 玩家被双插时，用原版目标索引输出两名具名 NPC，取代“他们的”泛称。
        {
          srcmatch: /(?:他们的鸡巴插到你的<<pussy>>里。|Their cocks penetrate your <<pussy>>\.)/,
          to: '<<deadwood-reblooms-double-status "player-vagina">>',
          expected: 1
        },
        {
          srcmatch: /(?:他们的鸡巴插到你的菊穴里。|Their cocks penetrate your anus\.)/,
          to: '<<deadwood-reblooms-double-status "player-anus">>',
          expected: 1
        },
        // NPC 承受双插时，只替换阴茎状态行，目标选择、动作表和原版单插状态保持不变。
        {
          srcmatch: /(?:<<combatPersons>>的小穴裹住了你的<<penis>>。|<<combatPersons>> vagina envelops your <<penis>>\.)/,
          to: '<<deadwood-reblooms-double-status "NPC-vagina">>',
          expected: 1
        },
        {
          srcmatch: /(?:<<combatPersons>>的屁股包裹着你的<<penis>>。|<<combatPersons>> ass envelops your <<penis>>\.)/,
          to: '<<deadwood-reblooms-double-status "NPC-anus">>',
          expected: 1
        },
        // 双目标锁定只替换原版用于显示目标的表达式，保留整行状态文本、颜色和高潮分支。
        {
          srcmatchgroup: /<<personSelect \$leglocktarget>><<combatperson>>|\$NPCList\[\$leglocktarget\]\.pronouns\.him/g,
          to: '<<if $Breakthroughs.promiscuity.leg_lock.length>><<deadwood-reblooms-double-leglock-targets $Breakthroughs.promiscuity.leg_lock>><<else>>$&<</if>>',
          expected: 2
        }
      ],
      'Widgets Combat Man-Combat': [
        // 同伴已有明确目标，跳过原版面向 PC 的动作。
        {
          srcmatchgroup: /<<(?:hand|chest)_section>>/g,
          to: '<<if !maplebirch.get("Breakthroughs").promiscuity.doublePenetration.isPartner(_n)>>$&<</if>>',
          expected: 2
        },
        // 命名 NPC 对白仍默认面向 PC，双插同伴改用明确写出承受者的回合文本，并阻止随后生成泛用对白。
        {
          srcmatch: /<<namedNpcComments (\$NPCList\[_n\]\.fullDescription|_n)>>/,
          to: '<<if maplebirch.get("Breakthroughs").promiscuity.doublePenetration.isPartner(_n)>><<deadwood-reblooms-double-turn>><<set _noNameComment to false>><<else>><<namedNpcComments $1>><</if>>',
          expected: 1
        }
      ],
      'Widgets Ejaculation': [
        // 双插同伴是第二名受锁者时，原版主动拔出判定也要识别双目标锁定。
        {
          src: '<<if _npcSlot is $leglocktarget',
          applyafter: ' or ($Breakthroughs.promiscuity.leg_lock.includes(_npcSlot))',
          expected: 1
        },
        // 第二名插入者由扩展组件处理，避免原版把其自定义状态误判为射入 PC。
        {
          src: '<<combatInseminate _npcSlot>>',
          to: '<<if !maplebirch.get("Breakthroughs").promiscuity.doublePenetration.isPartner(_npcSlot)>><<combatInseminate _npcSlot>><</if>>',
          expected: 1
        },
        // 由原版分发具名 NPC，第二名参与者仅执行自己的结算。
        {
          src: '<<namedNpcEjaculation $NPCList[_npcSlot].fullDescription _args[0]>>',
          to: '<<if maplebirch.get("Breakthroughs").promiscuity.doublePenetration.isPartner(_npcSlot)>><<unset _noNamedNpcEjaculation>><<deadwood-reblooms-double-ejaculation>><<else>><<namedNpcEjaculation $NPCList[_npcSlot].fullDescription _args[0]>><</if>>',
          expected: 1
        }
      ]
    }
  });
}
