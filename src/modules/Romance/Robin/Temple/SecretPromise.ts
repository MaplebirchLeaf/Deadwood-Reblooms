import type RobinTemple from '../Temple';
import type { SecretPromiseState } from '../../../constants/romance/robin/temple';

type Partner = 'Robin' | 'Sydney';
const bond = { Robin: 80, Sydney: 125 };

export default class SecretPromise {
  constructor(private readonly temple: RobinTemple) {}

  public get state(): SecretPromiseState {
    return this.temple.state.secret;
  }

  /** 不屈意志抵抗耳液操控，不免除仪式代价或怨灵追猎。 */
  public get unyielding(): boolean {
    return this.temple.core.get('Breakthroughs')?.unlocked('willpower') ?? false;
  }

  public get steady(): boolean {
    return this.unyielding || currentSkillValue('willpower') >= 500;
  }

  public get first(): Partner | '' {
    if (V.templePromised === 'Sydney' && !this.temple.state.temple_promised) return 'Sydney';
    return !V.templePromised && this.temple.state.temple_promised === 'Robin' ? 'Robin' : '';
  }

  public get known(): boolean {
    return this.state.folio || this.state.stage !== 'none';
  }

  public get canRead(): boolean {
    return (
      !this.known &&
      V.passage === 'Temple Scriptorium' &&
      ['monk', 'priest'].includes(V.temple_rank) &&
      this.safe &&
      !V.combat &&
      !V.possessed &&
      (V.temple_calligraphy >= 10 || V.Temple?.duties.rewards.includes('ritual') === true)
    );
  }

  private get safe(): boolean {
    return !(V.replayScene || V.statFreeze || V.frozenValues || V.nextPassage || V.nextPassageCheck || V.eventforced);
  }

  private get prepared(): boolean {
    return this.knowsRoute && this.state.robin_day >= 0 && this.state.sydney_day >= 0;
  }

  public objection(name: Partner): 'bond' | 'jealousy' | '' {
    const { love } = C.npc[name];
    if (!window.isLoveInterest(name) || love < bond[name]) return 'bond';
    // 沿用原版的恋人位置和好感。已立誓或未放在首位的一方更在意自己的位置。
    return (this.first === name || V.loveInterest.primary !== name) && love < bond[name] + 20 ? 'jealousy' : '';
  }

  /** 欲望约束当场参与。曾经答应赴约，仍须等两人当面同意下水。 */
  public get wants(): Readonly<Record<Partner, boolean>> {
    return { Robin: !this.objection('Robin') && C.npc.Robin.lust >= 60, Sydney: !this.objection('Sydney') && C.npc.Sydney.lust >= 60 };
  }

  /** 检查实际器具，不以讨论过拆除或完成过承诺代替当前状态。 */
  public get unfitted(): boolean {
    if (window.playerChastity() || window.playerChastity(['penis', 'vagina', 'anus'])) return false;
    return ['Robin', 'Sydney'].every(name => ['anus', 'vagina', 'penis'].every(slot => C.npc[name].chastity[slot] === ''));
  }

  public get eligible(): boolean {
    const first = this.first;
    return Boolean(
      first &&
      (!this.state.first || this.state.first === first) &&
      this.known &&
      this.temple.member &&
      this.temple.available &&
      this.temple.core.get('Romance')?.sydney.available &&
      this.unfitted &&
      V.robinromance === 1 &&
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
      !this.temple.state.punish &&
      this.safe &&
      !V.possessed
    );
  }

  /** 已有追猎走原版流程，怨灵的警戒只在玩家继续接近时结算。 */
  public get threatened(): boolean {
    return Boolean(V.possessed || V.wraith?.hunt > 0 || V.foresthunt > 0);
  }

  public get watched(): boolean {
    const wraith = V.wraith;
    return Boolean(
      wraith?.state &&
      !V.wraithSkip &&
      npcCanHunt('Ivory Wraith') &&
      (wraith.state === 'haunt' || ['dead', 'sold'].includes(wraith.offspring) || V.wraithAngerCooldown > 0 || wraith.timer >= 10 || C.npc['Ivory Wraith'].lust >= 20)
    );
  }

  public get knowsRoute(): boolean {
    const exhibition = V.LifeSimulation?.history_project;
    const { State } = this.temple.core.SugarCube;
    return (
      this.state.survey_day >= 0 ||
      (exhibition?.ruin ?? 0) > 0 ||
      exhibition?.lake_sketch === 'explained' ||
      exhibition?.lake_sketch === 'labelled' ||
      Boolean(V.Temple?.necklace?.returned_once || V.lakeRuin?.rune || V.lakeRuin?.key === 2) ||
      ['Lake Ruin', 'Lake Ruin Deep', 'Lake Ruin Plinth'].some(passage => State.hasPlayed(passage))
    );
  }

  public get surveyOpen(): boolean {
    return this.eligible && this.state.stage === 'research' && !this.knowsRoute && Time.dayState === 'day' && !Weather.isFrozen('lake') && !this.threatened && !V.combat;
  }

  public get surveyMinutes(): number {
    return currentSkillValue('skulduggery') >= 400 ? 20 : 30;
  }

  public get ready(): boolean {
    const s = this.state;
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
    const s = this.state;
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
      V.NPCList.some((npc: { fullDescription: string; virginity: { temple: boolean | string } }) => npc.fullDescription === 'Robin' && npc.virginity.temple === true) &&
      V.NPCList.some((npc: { fullDescription: string; virginity: { temple: boolean | string } }) => npc.fullDescription === 'Sydney' && npc.virginity.temple === true) &&
      ((s.first === 'Robin' && this.temple.state.temple_promised === 'Robin' && !V.templePromised) || (s.first === 'Sydney' && V.templePromised === 'Sydney' && !this.temple.state.temple_promised))
    );
  }

  public get active(): boolean {
    const { stage, night } = this.state;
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
    const day = name === 'Robin' ? this.state.robin_day : this.state.sydney_day;
    if (day >= 0 || V.combat || !this.eligible || !['none', 'research'].includes(this.state.stage)) return false;
    if (name === 'Robin') {
      if (this.temple.canTalk) return true;
      return V.location === 'temple' && V.exposed <= 0 && (this.temple.canPray || Boolean(this.temple.templeWork));
    }
    if (V.location === 'deadwood_home') {
      const estate = this.temple.core.get('Finance')?.realEstate;
      return Boolean(estate?.current && estate.household.common.some(resident => resident.id === 'Sydney') && estate.life.free('Sydney', 0));
    }
    if (V.location === 'sirris_estate') return T.sydney_at_estate === true;
    if (V.location === 'temple') return T.sydney_location === 'temple' && !['sleep', 'mass', 'anguish'].includes(V.sydney_templeWork);
    return (V.location === 'school' && V.bus === 'schoollibrary' && T.sydney_location === 'library') || (V.location === 'adult_shop' && T.sydney_location === 'shop');
  }

  public agree(name: Partner): boolean {
    if (!this.canAsk(name) || this.objection(name)) return false;
    const state = this.state;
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
    this.state.survey_day = Time.days;
    return true;
  }

  public depart(): boolean {
    if (!this.ready) return false;
    this.state.stage = 'travelling';
    if (this.state.survey_day < 0) this.state.survey_day = Time.days;
    this.state.night = Time.days;
    this.state.witness_day = -1;
    this.state.trial = '';
    return true;
  }

  public enter(): boolean {
    if (this.state.stage !== 'decision' || !this.active || !this.wants.Robin || !this.wants.Sydney) return false;
    this.state.stage = 'ritual';
    this.state.rite_round = 0;
    return true;
  }

  public discuss(): boolean {
    if (!this.active || this.state.stage !== 'travelling') return false;
    this.state.stage = 'decision';
    return true;
  }

  public cancel(): void {
    const s = this.state;
    if (!['travelling', 'decision', 'ritual'].includes(s.stage)) return;
    s.stage = 'research';
    s.trial = '';
    this.closeRite();
  }

  public choose(choice: 'burden' | 'exit'): boolean {
    if (!this.active || this.state.stage !== 'ritual' || (choice === 'burden' ? this.state.trial !== '' : this.state.trial !== 'burden')) return false;
    this.state.trial = choice;
    return true;
  }

  public advance(stage: 1 | 2 | 3 | 4 | 5 | 6 | 7): boolean {
    if (!this.state.rite_active) return false;
    if (this.state.rite_stage >= stage) return false;
    this.state.rite_stage = stage;
    return true;
  }

  public closeRite(): boolean {
    if (!this.state.rite_active) return false;
    this.state.rite_active = false;
    this.state.rite_stage = 0;
    return true;
  }

  public finish(): boolean {
    const { witness_day, stage, trial } = this.state;
    if (!this.active || witness_day < 0 || stage !== 'ritual' || !['exit', 'steady'].includes(trial) || this.objection('Robin') || this.objection('Sydney')) return false;
    this.temple.state.dual_promise = true;
    this.temple.state.temple_promised = 'Robin';
    this.temple.state.stage = 'promised';
    V.templePromised = 'Sydney';
    this.state.stage = 'complete';
    this.state.rite_done = true;
    return true;
  }
}
