import { activeNPC, hasPenis } from './Target';

export type NPCDoubleOrifice = 'vagina' | 'anus';
type NPCDoubleStage = 'entrance' | 'imminent' | 'penetrated';

export interface NPCDoublePenetrationData {
  recipient: number;
  partner: number;
  partner_location?: string | number;
  partner_vagina?: string | number;
  orifice: NPCDoubleOrifice;
  stage: NPCDoubleStage;
}

// 沿用原版“插入另一名 NPC”的 other 阶段命名，不含 vagina/anus/double，避免原版把同伴误判为正在插入 PC。
const PARTNER_STATES = { entrance: 'otherentrance', imminent: 'otherimminent', penetrated: 'otherpenetrated' };
const PARTNER_BODY = 'idle';
const STAGES: Record<NPCDoubleOrifice, Record<string, NPCDoubleStage>> = {
  vagina: { entrance: 'entrance', imminent: 'imminent', penetrated: 'penetrated' },
  anus: { otheranusentrance: 'entrance', otheranusimminent: 'imminent', otheranus: 'penetrated' }
};

export default class NPCDoublePenetration {
  public stage(part: NPCDoubleOrifice): NPCDoubleStage | undefined {
    return V.penisuse === `other${part}` ? STAGES[part][V.penisstate] : undefined;
  }

  // 引导和请求可以在成功后腾出参与者的部位，实际加入前再确认空闲。
  public canInvite(target: number, part: NPCDoubleOrifice): boolean {
    const enabled = part === 'vagina' ? V.settings.vaginalDoubleEnabled && V.player.vaginaExist : V.settings.analEnabled && V.settings.analDoubleEnabled;
    const primary = V[`${part}target`];
    if (!enabled || V[`${part}use`] !== 'penis' || primary === target || playerChastity(part) || !hasPenis(target)) return false;
    const npc = activeNPC(primary);
    return !!npc && [part, part + 'entrance', part + 'imminent'].includes(npc.penis);
  }

  public canJoinNPC(target: number, part: NPCDoubleOrifice): boolean {
    const enabled = part === 'vagina' ? V.settings.vaginalDoubleEnabled : V.settings.analEnabled && V.settings.analDoubleEnabled;
    return (
      enabled &&
      V.enemytype === 'man' &&
      !!this.stage(part) &&
      target !== V.penistarget &&
      !!activeNPC(V.penistarget) &&
      V.Breakthroughs.promiscuity.double_penetration?.partner !== target &&
      hasPenis(target) &&
      window.playerPenisSize() >= 2 &&
      V.NPCList[target].penissize >= 2
    );
  }

  // 阴道与肛门双插可以同时存在，锁腿需要得到当前所有实际插入 PC 的 NPC。
  public playerPenetrators(): number[] {
    const targets = new Set<number>();
    for (const part of ['vagina', 'anus'] as const) {
      if (V[`${part}use`] !== 'penisdouble' || V[`${part}state`] !== 'doublepenetrated') continue;
      const first = V[`${part}target`],
        second = V[`${part}doubletarget`];
      if (first !== second && activeNPC(first) && activeNPC(second)) targets.add(first).add(second);
    }
    return [...targets];
  }

  public get canLock(): boolean {
    if (V.combat !== 1 || V.leglocktarget != null || V.feetuse !== 0) return false;
    const stat = V.enemytype === 'man' ? 'promiscuity' : 'deviancy';
    return (V.Breakthroughs.traits.promiscuity || V.promiscuityIgnore || window.hasSexStat(stat, 6)) && this.playerPenetrators().includes(V.feettarget);
  }

  public get canUsePleasure(): boolean {
    if (!this.visible) return false;
    const stat = V.enemytype === 'man' ? 'promiscuity' : 'deviancy';
    return V.Breakthroughs.traits.promiscuity || (V.consensual === 1 && (V.promiscuityIgnore || (V.awareness >= 300 && window.hasSexStat(stat, 5))) && currentSkillValue('penileskill') >= 800);
  }

  public get visible(): boolean {
    return this.activeStage === 'penetrated';
  }

  public isPartner(index: number): boolean {
    return V.Breakthroughs.promiscuity.double_penetration?.partner === index && !!this.activeStage;
  }

  // 玩家身上的阴道、肛门双插沿用原版状态，两组可同时存在，也不会占用 NPC 目标双插的数据。
  public canJoinPlayer(target: number, orifice: NPCDoubleOrifice): boolean {
    return this.canInvite(target, orifice) && V.NPCList[target].penis === 0;
  }

  // 把指定 NPC 写入原版第二目标，后续动作、X-ray 与射精都继续由原版双插逻辑处理。
  public joinPlayer(target: number, orifice: NPCDoubleOrifice): boolean {
    if (!this.canJoinPlayer(target, orifice)) return false;
    const npc = V.NPCList[target];
    npc.location ??= {};
    npc.location.genitals = 'genitals';
    if (V.enemytype === 'beast') npc.stance = 'top';
    // 原版开始双插时会先释放正在占用对应穴位的手，避免部位同时保留两种动作。
    if (V.leftarm === orifice) V.leftarm = 0;
    if (V.rightarm === orifice) V.rightarm = 0;

    const primary = V.NPCList[V[`${orifice}target`]];
    V[`${orifice}doubletarget`] = target;
    V[`${orifice}use`] = 'penisdouble';
    V[`${orifice}actiondefault`] = orifice === 'vagina' ? 'vaginatopenisdouble' : 'penisdoubletease';
    V[`${orifice}state`] = primary.penis === orifice ? 'doublepenetrated' : primary.penis === orifice + 'imminent' ? 'doubleimminent' : 'doubleentrance';
    primary.penis += 'double';
    npc.penis = orifice + 'entrancedouble';
    return true;
  }

  // 记录目标和第二名插入者，PC 仍沿用原版 $penis* 状态。
  public begin(partner: number, orifice: NPCDoubleOrifice): boolean {
    if (!this.canJoinNPC(partner, orifice) || V.NPCList[partner].penis !== 0) return false;
    const partnerNPC = V.NPCList[partner];
    this.clear();

    V.Breakthroughs.promiscuity.double_penetration = {
      recipient: V.penistarget,
      partner,
      partner_location: partnerNPC.location.genitals,
      partner_vagina: partnerNPC.vagina,
      orifice,
      stage: this.stage(orifice)!
    };
    partnerNPC.location.genitals = 'genitals';
    return this.update();
  }

  // 每回合跟随 PC 的插入阶段，目标变化、拔出或 NPC 退场时立即清理。
  public update(): boolean {
    this.updateLegLock();
    const pair = V.Breakthroughs.promiscuity.double_penetration;
    if (!pair) return false;
    const stage = this.activeStage;
    if (!stage) {
      this.clear();
      return false;
    }

    pair.stage = stage;
    const partner = V.NPCList[pair.partner];
    partner.penis = PARTNER_STATES[pair.stage];
    if (pair.partner_vagina === 0) partner.vagina = PARTNER_BODY;
    return true;
  }

  public clear(): void {
    const pair = V.Breakthroughs.promiscuity.double_penetration;
    if (!pair) return;
    const partner = V.NPCList[pair.partner];
    if (partner && Object.values(PARTNER_STATES).includes(partner.penis)) {
      partner.penis = 0;
      partner.location.genitals = pair.partner_location ?? 0;
    }
    if (pair.partner_vagina === 0 && partner?.vagina === PARTNER_BODY) partner.vagina = 0;
    V.Breakthroughs.promiscuity.double_penetration = null;
  }

  private updateLegLock(): void {
    const targets = V.Breakthroughs.promiscuity.leg_lock;
    if (!targets.length) return;
    const activeTargets = this.playerPenetrators();
    const stillLocked = targets.length >= 2 && targets.length === activeTargets.length && targets.every(target => activeTargets.includes(target));
    if (V.feetuse !== 'legLock' || !stillLocked) {
      if (V.feetuse === 'legLock') V.feetuse = 0;
      V.leglocktarget = undefined;
      V.Breakthroughs.promiscuity.leg_lock = [];
    }
  }

  private get activeStage(): NPCDoubleStage | undefined {
    const pair = V.Breakthroughs.promiscuity.double_penetration;
    if (!pair || V.combat !== 1 || V.penistarget !== pair.recipient || !activeNPC(pair.recipient) || !activeNPC(pair.partner)) return;
    return this.stage(pair.orifice);
  }
}
