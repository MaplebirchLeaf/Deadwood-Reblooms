import type RobinTemple from '../Temple';

/** 异教仪式路线只记录实际完成的调查、共同见闻、谈话与选择。 */
export interface SecretPromiseState {
  stage: 'none' | 'research' | 'travelling' | 'decision' | 'ritual' | 'complete';
  folio: boolean;
  first: '' | 'Robin' | 'Sydney';
  robin_day: number;
  sydney_day: number;
  survey_day: number;
  witness_day: number;
  night: number;
  trial: '' | 'burden' | 'exit' | 'steady';
  /** 岸边后续同席的进行状态，读档后仍能回到该场景。 */
  rite_active: boolean;
  /** 亵渎仪式阶段。0 未开始，1 下沉，2 触手，3 致幻，4 同席，5 再下潜，6 合唱，7 收束。 */
  rite_stage: number;
  /** 同席阶段的连续次数。与祈祷室的 loveDrunk 同构，每次重入递增，驱动台词与致幻加深。 */
  rite_round: number;
  /** 完成誓约后，由岸上的后日谈消费此标记以免重复结算。 */
  rite_done: boolean;
  dream: { active: boolean; day: number; stage: number; round: number; seen: boolean };
}

type Partner = 'Robin' | 'Sydney';
const bond = { Robin: 80, Sydney: 125 };

export default class SecretPromise {
  constructor(private readonly temple: RobinTemple) {}

  public get willpowerUnlocked(): boolean {
    return !!this.temple.core.get('Breakthroughs') && V.Breakthroughs.lock.willpower;
  }

  public get steady(): boolean {
    return this.willpowerUnlocked || currentSkillValue('willpower') >= 500;
  }

  public get first(): Partner | '' {
    if (V.templePromised === 'Sydney' && !V.Romance.robin.temple.temple_promised) return 'Sydney';
    return !V.templePromised && V.Romance.robin.temple.temple_promised === 'Robin' ? 'Robin' : '';
  }

  public get known(): boolean {
    return V.Romance.robin.temple.secret.folio || V.Romance.robin.temple.secret.stage !== 'none';
  }

  public get canRead(): boolean {
    return !this.known && V.passage === 'Temple Scriptorium' && ['monk', 'priest'].includes(V.temple_rank) && this.safe && !V.combat && !V.possessed && V.temple_calligraphy >= 10;
  }

  private get safe(): boolean {
    return !(V.replayScene || V.statFreeze || V.frozenValues || V.nextPassage || V.nextPassageCheck || V.eventforced);
  }

  private get prepared(): boolean {
    return this.knowsRoute && V.Romance.robin.temple.secret.robin_day >= 0 && V.Romance.robin.temple.secret.sydney_day >= 0;
  }

  public objection(name: Partner): 'bond' | 'jealousy' | '' {
    const { love } = C.npc[name];
    if (!isLoveInterest(name) || love < bond[name]) return 'bond';
    // 沿用原版的恋人位置和好感。已立誓或未放在首位的一方更在意自己的位置。
    return (this.first === name || V.loveInterest.primary !== name) && love < bond[name] + 20 ? 'jealousy' : '';
  }

  /** 欲望约束当场参与。曾经答应赴约，仍须等两人当面同意下水。 */
  public get wants(): Readonly<Record<Partner, boolean>> {
    return { Robin: !this.objection('Robin') && C.npc.Robin.lust >= 60, Sydney: !this.objection('Sydney') && C.npc.Sydney.lust >= 60 };
  }

  /** 检查实际器具，不以讨论过拆除或完成过承诺代替当前状态。 */
  public get unfitted(): boolean {
    if (playerChastity() || playerChastity('anus')) return false;
    return ['Robin', 'Sydney'].every(name => (['anus', 'vagina', 'penis'] as const).every(slot => C.npc[name].chastity[slot] === ''));
  }

  public get eligible(): boolean {
    const first = this.first;
    return Boolean(
      first &&
      (!V.Romance.robin.temple.secret.first || V.Romance.robin.temple.secret.first === first) &&
      this.known &&
      this.temple.member &&
      this.temple.available &&
      this.temple.core.get('Romance')?.sydney.available &&
      this.unfitted &&
      V.robin.romance &&
      V.sydneyromance === 1 &&
      // 对齐 sydneyStatusCheck 的堕落分支，纯洁与中立悉尼都不会接受。
      C.npc.Sydney.purity < 50 &&
      C.npc.Sydney.corruption >= 10 &&
      // 悉尼已有承诺时不再走堕落仪式，作为第二位对象时须先完成它。
      (first === 'Sydney' || V.sydneySeen?.includes('corruptroom')) &&
      C.npc.Sydney.virginity.temple === true &&
      C.npc.Robin.virginity.temple === true &&
      V.player.virginity.temple === true &&
      V.temple_rank &&
      V.temple_rank !== 'prospective' &&
      // 只有走到淫乱 6 的 PC 才会把罗宾与悉尼带进这场亵渎仪式。
      hasSexStat('promiscuity', 6) &&
      !V.Romance.robin.temple.punish &&
      this.safe &&
      !V.possessed
    );
  }

  /** 已有追猎走原版流程，怨灵的警戒只在玩家继续接近时结算。 */
  public get threatened(): boolean {
    return Boolean(V.possessed || V.ivoryWraith.hunt.progress > 0 || V.foresthunt > 0);
  }

  public get watched(): boolean {
    const wraith = V.ivoryWraith;
    return Boolean(
      wraith?.state &&
      !V.ivoryWraith.hunt.sentAway &&
      npcCanHunt('Ivory Wraith') &&
      (wraith.state === 'haunt' || ['dead', 'sold'].includes(wraith.offspring.status) || wraith.offspring.angerDaysLeft > 0 || wraith.hunt.chance >= 10 || C.npc['Ivory Wraith'].lust >= 20)
    );
  }

  public get knowsRoute(): boolean {
    const exhibition = V.LifeSimulation?.history_project;
    const { State } = this.temple.core.SugarCube;
    return (
      V.Romance.robin.temple.secret.survey_day >= 0 ||
      (exhibition?.ruin ?? 0) > 0 ||
      Boolean(V.lakeRuin?.rune || V.lakeRuin?.key === 2) ||
      ['Lake Ruin', 'Lake Ruin Deep', 'Lake Ruin Plinth'].some(passage => State.hasPlayed(passage))
    );
  }

  public get surveyOpen(): boolean {
    return this.eligible && V.Romance.robin.temple.secret.stage === 'research' && !this.knowsRoute && Time.dayState === 'day' && !Weather.isFrozen('lake') && !this.threatened && !V.combat;
  }

  public get surveyMinutes(): number {
    return currentSkillValue('skulduggery') >= 400 ? 20 : 30;
  }

  public get ready(): boolean {
    const s = V.Romance.robin.temple.secret;
    return (
      this.eligible &&
      s.stage === 'research' &&
      V.stress < V.stressmax - 40 &&
      V.pain < 50 &&
      V.tiredness < 1500 &&
      this.prepared &&
      !V.combat &&
      Time.isBloodMoon() &&
      Time.isBloodMoon(new DateTime(Time.date).addMinutes(10)) &&
      !Weather.isFrozen('lake') &&
      !V.laketeenspresent &&
      !this.threatened &&
      s.night !== Time.days
    );
  }

  /** 首次仪式尚未改写誓约，只在已同意的双人互动中保留其贞洁判定。 */
  public get protectsRiteVows(): boolean {
    const s = V.Romance.robin.temple.secret;
    return Boolean(
      s.stage === 'ritual' &&
      s.rite_active === true &&
      V.combat === 1 &&
      V.enemytype === 'man' &&
      V.consensual === 1 &&
      ((V.passage === 'Deadwood Reblooms Robin Temple Secret Sex' && s.rite_stage === 4) || (V.passage === 'Deadwood Reblooms Robin Temple Secret Madness' && s.rite_stage === 7)) &&
      V.player.virginity.temple === true &&
      C.npc.Robin.virginity.temple === true &&
      C.npc.Sydney.virginity.temple === true &&
      (V.NPCList as Array<{ fullDescription: string; virginity?: { temple: boolean | string } }>).some(npc => npc.fullDescription === 'Robin' && npc.virginity?.temple === true) &&
      (V.NPCList as Array<{ fullDescription: string; virginity?: { temple: boolean | string } }>).some(npc => npc.fullDescription === 'Sydney' && npc.virginity?.temple === true) &&
      ((s.first === 'Robin' && V.Romance.robin.temple.temple_promised === 'Robin' && !V.templePromised) ||
        (s.first === 'Sydney' && V.templePromised === 'Sydney' && !V.Romance.robin.temple.temple_promised))
    );
  }

  public get active(): boolean {
    const { stage, night } = V.Romance.robin.temple.secret;
    return (
      ['travelling', 'decision', 'ritual'].includes(stage) &&
      // 原版 Time.days 在 07:00 递增，午夜后的同行仍属于出发时的同一游戏日。
      night === Time.days &&
      Time.isBloodMoon() &&
      this.eligible &&
      this.prepared &&
      V.stress < V.stressmax - 12 &&
      // 仪式中的战斗疼痛交给原版结算。入水前的门槛不应阻断已开始的仪式。
      (stage === 'ritual' || V.pain < 50) &&
      V.tiredness < 1500 &&
      !Weather.isFrozen('lake') &&
      !this.threatened
    );
  }

  /** 只在实际在场的普通会面中提起誓约。 */
  public canAsk(name: Partner): boolean {
    const day = name === 'Robin' ? V.Romance.robin.temple.secret.robin_day : V.Romance.robin.temple.secret.sydney_day;
    if (day >= 0 || V.combat || !this.eligible || !['none', 'research'].includes(V.Romance.robin.temple.secret.stage)) return false;
    if (name === 'Robin') {
      if (this.temple.canTalk) return true;
      return V.location === 'temple' && V.exposed <= 0 && (this.temple.canPray || Boolean(this.temple.duty.shift));
    }
    if (V.location === 'deadwood_reblooms_home') {
      const estate = this.temple.core.get('Finance')?.realEstate;
      return Boolean(estate?.current && estate.household.common.some(resident => resident.id === 'Sydney') && estate.life.free('Sydney', 0));
    }
    if (V.location === 'sirris_estate') return T.sydney_at_estate === true;
    const { location, activity } = this.temple.core.npc.Schedule.get('Sydney').current;
    if (V.location === 'temple') return location === 'temple' && !['sleep', 'mass', 'anguish'].includes(activity ?? '');
    return (V.location === 'school' && V.bus === 'schoollibrary' && location === 'library') || (V.location === 'adult_shop' && location === 'shop');
  }

  public agree(name: Partner): boolean {
    if (!this.canAsk(name) || this.objection(name)) return false;
    const state = V.Romance.robin.temple.secret;
    if (state.stage === 'none') {
      state.first = this.first;
      state.stage = 'research';
    }
    const key = name === 'Robin' ? 'robin_day' : 'sydney_day';
    state[key] = Time.days;
    // 当面答应后留在当前房间。存档需保留这次确认。
    const entry = this.temple.core.SugarCube.State.current?.variables;
    const saved = (entry?.Romance as typeof V.Romance | undefined)?.robin.temple.secret;
    if (saved) Object.assign(saved, { first: state.first, stage: state.stage, [key]: state[key] });
    return true;
  }

  public survey(): boolean {
    if (!this.surveyOpen) return false;
    V.Romance.robin.temple.secret.survey_day = Time.days;
    return true;
  }

  public depart(): boolean {
    if (!this.ready) return false;
    V.Romance.robin.temple.secret.stage = 'travelling';
    if (V.Romance.robin.temple.secret.survey_day < 0) V.Romance.robin.temple.secret.survey_day = Time.days;
    V.Romance.robin.temple.secret.night = Time.days;
    V.Romance.robin.temple.secret.witness_day = -1;
    V.Romance.robin.temple.secret.trial = '';
    return true;
  }

  public enter(): boolean {
    if (V.Romance.robin.temple.secret.stage !== 'decision' || !this.active || !this.wants.Robin || !this.wants.Sydney) return false;
    V.Romance.robin.temple.secret.stage = 'ritual';
    V.Romance.robin.temple.secret.rite_round = 0;
    return true;
  }

  public discuss(): boolean {
    if (!this.active || V.Romance.robin.temple.secret.stage !== 'travelling') return false;
    V.Romance.robin.temple.secret.stage = 'decision';
    return true;
  }

  public cancel(): void {
    const s = V.Romance.robin.temple.secret;
    if (!['travelling', 'decision', 'ritual'].includes(s.stage)) return;
    s.stage = 'research';
    s.trial = '';
    this.closeRite();
  }

  public choose(choice: 'burden' | 'exit'): boolean {
    if (!this.active || V.Romance.robin.temple.secret.stage !== 'ritual' || (choice === 'burden' ? V.Romance.robin.temple.secret.trial !== '' : V.Romance.robin.temple.secret.trial !== 'burden'))
      return false;
    V.Romance.robin.temple.secret.trial = choice;
    return true;
  }

  public advance(stage: 1 | 2 | 3 | 4 | 5 | 6 | 7): boolean {
    if (!V.Romance.robin.temple.secret.rite_active) return false;
    if (V.Romance.robin.temple.secret.rite_stage >= stage) return false;
    V.Romance.robin.temple.secret.rite_stage = stage;
    return true;
  }

  public closeRite(): boolean {
    if (!V.Romance.robin.temple.secret.rite_active) return false;
    V.Romance.robin.temple.secret.rite_active = false;
    V.Romance.robin.temple.secret.rite_stage = 0;
    return true;
  }

  public finish(): boolean {
    const { witness_day, stage, trial } = V.Romance.robin.temple.secret;
    if (!this.active || witness_day < 0 || stage !== 'ritual' || !['exit', 'steady'].includes(trial) || this.objection('Robin') || this.objection('Sydney')) return false;
    V.Romance.robin.temple.dual_promise = true;
    V.Romance.robin.temple.temple_promised = 'Robin';
    V.Romance.robin.temple.stage = 'promised';
    V.templePromised = 'Sydney';
    V.Romance.robin.temple.secret.stage = 'complete';
    V.Romance.robin.temple.secret.rite_done = true;
    return true;
  }
}
