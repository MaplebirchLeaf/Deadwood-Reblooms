// ./src/modules/Breakthroughs/NPCDoublePenetration.ts

type NPCDoubleOrifice = 'vagina' | 'anus';
type NPCDoubleStage = 'entrance' | 'imminent' | 'penetrated';

interface NPCDoublePenetrationState {
  recipient: number;
  partner: number;
  partner_location?: string | number;
  partner_vagina?: string | number;
  orifice: NPCDoubleOrifice;
  stage: NPCDoubleStage;
  player_leg_lock?: NPCDoublePlayerLegLockState;
}

interface NPCDoublePlayerLegLockState {
  targets: number[];
}

export type NPCDoublePenetrationData = Partial<NPCDoublePenetrationState>;

// 沿用原版“插入另一名 NPC”的 other 阶段命名，不含 vagina/anus/double，避免原版把同伴误判为正在插入 PC。
const PARTNER_ENTRANCE = 'otherentrance';
const PARTNER_IMMINENT = 'otherimminent';
const PARTNER_PENETRATED = 'otherpenetrated';
const PARTNER_BODY = 'idle';
const PARTNER_STATES = [PARTNER_ENTRANCE, PARTNER_IMMINENT, PARTNER_PENETRATED];
const PLAYER_VAGINA_STATES = ['vaginaentrance', 'vaginaimminent', 'vagina'];
const PLAYER_ANUS_STATES = ['anusentrance', 'anusimminent', 'anus'];

class NPCDoublePenetration {
  private hasStrapon(index: number): boolean {
    return window.npcHasStrapon?.(index) ?? false;
  }

  public get state(): NPCDoublePenetrationState | undefined {
    // 战斗姿势必须属于当前存档，这里不缓存 NPC 引用，读档后从新的 NPCList 重新验证。
    const state = V.Breakthroughs?.npc_double_penetration;
    if (!state || typeof state.recipient !== 'number' || typeof state.partner !== 'number' || !state.orifice || !state.stage) return undefined;
    return state as NPCDoublePenetrationState;
  }

  public setPlayerLegLock(targets: number[]): void {
    const activeTargets = [...new Set(targets.map(Number))].filter(target => this.validNPC(target));
    if (activeTargets.length < 2) return;
    const state = V.Breakthroughs.npc_double_penetration ?? {};
    state.player_leg_lock = { targets: activeTargets };
    V.Breakthroughs.npc_double_penetration = state;
  }

  public clearPlayerLegLock(): void {
    const state = V.Breakthroughs?.npc_double_penetration;
    if (!state) return;
    delete state.player_leg_lock;
    if (typeof state.recipient !== 'number' || typeof state.partner !== 'number') V.Breakthroughs.npc_double_penetration = null;
  }

  public get playerLegLock(): NPCDoublePlayerLegLockState | undefined {
    return V.Breakthroughs?.npc_double_penetration?.player_leg_lock;
  }

  // 阴道与肛门双插可以同时存在，锁腿需要得到当前所有实际插入 PC 的 NPC。
  public playerPenetrators(orifice?: NPCDoubleOrifice): number[] {
    const targets: number[] = [];
    if ((!orifice || orifice === 'vagina') && V.vaginause === 'penisdouble' && V.vaginastate === 'doublepenetrated') {
      targets.push(Number(V.vaginatarget), Number(V.vaginadoubletarget));
    }
    if ((!orifice || orifice === 'anus') && V.anususe === 'penisdouble' && V.anusstate === 'doublepenetrated') {
      targets.push(Number(V.anustarget), Number(V.anusdoubletarget));
    }
    return [...new Set(targets)].filter(target => this.validNPC(target));
  }

  public get visible(): boolean {
    return this.state?.stage === 'penetrated' && this.valid;
  }

  public isPartner(index: number): boolean {
    return this.state?.partner === Number(index) && this.valid;
  }

  // NPC 目标双插只使用真正空闲的阴茎，不能把正在插入 PC 的 NPC 强行挪走。
  public canJoin(index: number): boolean {
    const target = Number(index);
    const npc = V.NPCList?.[target];
    return Number.isInteger(target) && !!npc && this.validNPC(target) && npc.penis === 0 && (npc.penissize > 0 || this.hasStrapon(target));
  }

  // 玩家身上的阴道、肛门双插沿用原版状态，两组可同时存在，也不会占用 NPC 目标双插的数据。
  public canJoinPlayer(index: number, orifice: NPCDoubleOrifice): boolean {
    const target = Number(index);
    const npc = V.NPCList?.[target];
    if (!(orifice === 'vagina' ? V.settings.vaginalDoubleEnabled : V.settings.analEnabled && V.settings.analDoubleEnabled) || window.playerChastity(orifice)) return false;
    if (!Number.isInteger(target) || !npc || !this.validNPC(target) || npc.penis !== 0 || (npc.penissize <= 0 && !this.hasStrapon(target))) return false;
    if (orifice === 'vagina') {
      const primary = V.NPCList?.[V.vaginatarget];
      return V.player?.vaginaExist && V.vaginause === 'penis' && Number(V.vaginatarget) !== target && this.validNPC(Number(V.vaginatarget)) && PLAYER_VAGINA_STATES.includes(primary.penis);
    }
    const primary = V.NPCList?.[V.anustarget];
    return V.anususe === 'penis' && Number(V.anustarget) !== target && this.validNPC(Number(V.anustarget)) && PLAYER_ANUS_STATES.includes(primary.penis);
  }

  // 把指定 NPC 写入原版第二目标，后续动作、X-ray 与射精都继续由原版双插逻辑处理。
  public joinPlayer(index: number, orifice: NPCDoubleOrifice): boolean {
    const target = Number(index);
    if (!this.canJoinPlayer(target, orifice)) return false;
    const npc = V.NPCList[target];
    npc.location ??= {};
    npc.location.genitals = 'genitals';
    if (V.enemytype === 'beast') npc.stance = 'top';
    // 原版开始双插时会先释放正在占用对应穴位的手，避免部位同时保留两种动作。
    if (V.leftarm === orifice) V.leftarm = 0;
    if (V.rightarm === orifice) V.rightarm = 0;

    if (orifice === 'vagina') {
      const primary = V.NPCList[V.vaginatarget];
      V.vaginadoubletarget = target;
      V.vaginause = 'penisdouble';
      V.vaginaactiondefault = 'vaginatopenisdouble';
      npc.penis = 'vaginaentrancedouble';
      if (primary.penis === 'vagina') {
        primary.penis = 'vaginadouble';
        V.vaginastate = 'doublepenetrated';
      } else if (primary.penis === 'vaginaimminent') {
        primary.penis = 'vaginaimminentdouble';
        V.vaginastate = 'doubleimminent';
      } else {
        primary.penis = 'vaginaentrancedouble';
        V.vaginastate = 'doubleentrance';
      }
      return true;
    }

    const primary = V.NPCList[V.anustarget];
    V.anusdoubletarget = target;
    V.anususe = 'penisdouble';
    V.anusactiondefault = 'penisdoubletease';
    npc.penis = 'anusentrancedouble';
    if (primary.penis === 'anus') {
      primary.penis = 'anusdouble';
      V.anusstate = 'doublepenetrated';
    } else if (primary.penis === 'anusimminent') {
      primary.penis = 'anusimminentdouble';
      V.anusstate = 'doubleimminent';
    } else {
      primary.penis = 'anusentrancedouble';
      V.anusstate = 'doubleentrance';
    }
    return true;
  }

  // 记录目标和第二名插入者，PC 仍沿用原版 $penis* 状态。
  public begin(recipient: number, partner: number, orifice: NPCDoubleOrifice): boolean {
    const recipientTarget = Number(recipient);
    const partnerTarget = Number(partner);
    if (!Number.isInteger(recipientTarget) || !Number.isInteger(partnerTarget) || recipientTarget === partnerTarget || !this.validNPC(recipientTarget) || !this.validNPC(partnerTarget)) return false;
    const partnerNPC = V.NPCList[partnerTarget];
    if (!this.canJoin(partnerTarget)) return false;
    const player_leg_lock = this.playerLegLock;
    this.clearNPCPenetration();

    V.Breakthroughs.npc_double_penetration = {
      recipient: recipientTarget,
      partner: partnerTarget,
      partner_location: partnerNPC.location?.genitals ?? 0,
      partner_vagina: partnerNPC.vagina,
      orifice,
      stage: this.pcStage(orifice),
      ...(player_leg_lock ? { player_leg_lock } : {})
    };
    partnerNPC.location ??= {};
    partnerNPC.location.genitals = 'genitals';
    partnerNPC.penis = this.partnerState(V.Breakthroughs.npc_double_penetration.stage);
    this.markRecipient(V.Breakthroughs.npc_double_penetration);
    // 双性 NPC 的空闲阴部会触发原版 vaginainit，造成其一边插入目标、一边随机转向 PC。
    if (partnerNPC.vagina === 0) partnerNPC.vagina = PARTNER_BODY;
    return this.update();
  }

  // 每回合跟随 PC 的插入阶段，目标变化、拔出或 NPC 退场时立即清理。
  public update(): boolean {
    this.updatePlayerLegLock();
    const state = this.state;
    if (!state) return false;
    if (!this.valid) {
      this.clearNPCPenetration();
      return false;
    }

    state.stage = this.pcStage(state.orifice);
    const partner = V.NPCList[state.partner];
    partner.penis = this.partnerState(state.stage);
    if (state.partner_vagina === 0) partner.vagina = PARTNER_BODY;
    this.markRecipient(state);
    return true;
  }

  public clear(): void {
    this.clearNPCPenetration();
    if (V.Breakthroughs) V.Breakthroughs.npc_double_penetration = null;
  }

  private clearNPCPenetration(): void {
    // 仅回滚本模块占用的第二目标和 recipient 标记，原版已经建立的其他插入状态继续保留。
    const state = this.state;
    const partner = state && V.NPCList?.[state.partner];
    if (partner && PARTNER_STATES.includes(partner.penis)) {
      partner.penis = 0;
      partner.location ??= {};
      partner.location.genitals = state?.partner_location ?? 0;
    }
    if (state?.partner_vagina === 0 && partner?.vagina === PARTNER_BODY) partner.vagina = 0;
    const recipient = state && V.NPCList?.[state.recipient];
    if (state && recipient?.Breakthroughs?.npc_double_penetration?.partner === state.partner) {
      delete recipient.Breakthroughs.npc_double_penetration;
      if (Object.keys(recipient.Breakthroughs).length === 0) delete recipient.Breakthroughs;
    }
    if (V.Breakthroughs && state) {
      const player_leg_lock = state.player_leg_lock;
      V.Breakthroughs.npc_double_penetration = player_leg_lock ? { player_leg_lock } : null;
    }
  }

  private updatePlayerLegLock(): void {
    const lock = this.playerLegLock;
    if (!lock) return;
    const targets = lock.targets.map(Number);
    const activeTargets = this.playerPenetrators();
    const stillLocked = targets.length >= 2 && targets.length === activeTargets.length && targets.every(target => activeTargets.includes(target));
    if (V.feetuse !== 'legLock' || !stillLocked) {
      V.feetuse = 0;
      V.leglocktarget = undefined;
      this.clearPlayerLegLock();
    }
  }

  private get valid(): boolean {
    const state = this.state;
    if (!state || V.combat !== 1 || Number(V.penistarget) !== state.recipient) return false;
    if (!this.validNPC(state.recipient) || !this.validNPC(state.partner)) return false;
    return state.orifice === 'vagina'
      ? V.penisuse === 'othervagina' && ['entrance', 'imminent', 'penetrated'].includes(V.penisstate)
      : V.penisuse === 'otheranus' && ['otheranusentrance', 'otheranusimminent', 'otheranus'].includes(V.penisstate);
  }

  private validNPC(index: number): boolean {
    const npc = V.NPCList?.[index];
    return npc?.active === 'active' && npc.stance !== 'defeated';
  }

  private markRecipient(state: NPCDoublePenetrationState): void {
    const recipient = V.NPCList[state.recipient];
    recipient.Breakthroughs ??= {};
    recipient.Breakthroughs.npc_double_penetration = { partner: state.partner, orifice: state.orifice, stage: state.stage };
  }

  private pcStage(orifice: NPCDoubleOrifice): NPCDoubleStage {
    if (orifice === 'anus') {
      if (V.penisstate === 'otheranus') return 'penetrated';
      return V.penisstate === 'otheranusimminent' ? 'imminent' : 'entrance';
    }
    if (V.penisstate === 'penetrated') return 'penetrated';
    return V.penisstate === 'imminent' ? 'imminent' : 'entrance';
  }

  private partnerState(stage: NPCDoubleStage): string {
    if (stage === 'penetrated') return PARTNER_PENETRATED;
    return stage === 'imminent' ? PARTNER_IMMINENT : PARTNER_ENTRANCE;
  }
}

export default NPCDoublePenetration;
