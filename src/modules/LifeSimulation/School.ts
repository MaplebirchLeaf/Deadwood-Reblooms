import Random from '../DeadwoodReblooms/Random';
import schoolData from '../../assets/life-simulation/school.json';
import type { HistoryProjectState } from '../constants/life-simulation';

type SchoolRole = 'student' | 'prefect' | 'president';

export type SchoolDressPolicy = 'uniform' | 'free' | 'revealing' | 'optionalNudity' | 'nudeDay' | 'mandatoryNudity';

type SchoolApprovalRoute = 'none' | 'formal' | 'petition' | 'pressure';

type SchoolDutyOutcome = 'enforce' | 'mediate' | 'pressure' | 'overlook' | 'inviteAccepted' | 'inviteRefused';

export type SchoolStudent = 'Robin' | 'Sydney' | 'Kylar' | 'Whitney';

export interface SchoolState {
  role: SchoolRole;
  attendance_exempt: boolean;
  attendance_day: number;
  // 住宅与西里斯庄园共用每日一次的课后辅导机会。
  study_session_day: number;
  swimming: { coached_day: number; requested_day: number };
  council: {
    work_day: number;
    work: 'records' | 'mediate' | 'enforce' | 'delegate' | null;
    rest_day: number;
    study_day: number;
    /** 上次在学生会室里私会某个同学的游戏日。 */
    private_day: number;
    /** 上次私会的对象，用于后续文案。 */
    private_with: SchoolStudent | null;
  };
  leighton_approval_day: number;
  bailey_signed: boolean;
  student_support: number;
  staff_support: number;
  corruption: number;
  feedback: [number, number, number] | null;
  duties: {
    completed: number;
    last_day: number;
    target: SchoolStudent | null;
    encounter: SchoolStudent | null;
  };
  dress: {
    active: SchoolDressPolicy;
    highest: SchoolDressPolicy;
    previous: SchoolDressPolicy;
    proposal: SchoolDressPolicy | null;
    route: SchoolApprovalRoute;
    trial_until: number;
    cooldown_until: number;
  };
  clothes_stored: boolean;
  locker_stored_at: number;
  locker_checked_day: number;
  locker_thefts: number;
  locker_missing: { name: string; cn_name: string } | null;
}

interface SchoolPolicyRequirements {
  student_support: number;
  staff_support: number;
  corruption: number;
  leightonLove: number;
}

export const DEFAULT_SCHOOL_STATE: SchoolState = {
  role: 'student',
  attendance_exempt: false,
  attendance_day: -1,
  study_session_day: -1,
  swimming: { coached_day: -1, requested_day: -1 },
  council: { work_day: -1, work: null, rest_day: -1, study_day: -1, private_day: -1, private_with: null },
  leighton_approval_day: -1,
  bailey_signed: false,
  student_support: 20,
  staff_support: 20,
  corruption: 0,
  feedback: null,
  duties: {
    completed: 0,
    last_day: -1,
    target: null,
    encounter: null
  },
  dress: {
    active: 'uniform',
    highest: 'uniform',
    previous: 'uniform',
    proposal: null,
    route: 'none',
    trial_until: 0,
    cooldown_until: 0
  },
  clothes_stored: false,
  locker_stored_at: 0,
  locker_checked_day: -1,
  locker_thefts: 0,
  locker_missing: null
};

const DRESS_POLICIES: readonly SchoolDressPolicy[] = ['uniform', 'free', 'revealing', 'optionalNudity', 'nudeDay', 'mandatoryNudity'];

// 制服政策按此顺序升级，highest 记录已保住的最高等级，active 可在一周试行后回退。
const POLICY_REQUIREMENTS: Record<SchoolDressPolicy, SchoolPolicyRequirements> = schoolData.policyRequirements;

export const SCHOOL_STUDENT_ROSTER: readonly SchoolStudent[] = ['Robin', 'Sydney', 'Kylar', 'Whitney'];

export const SCHOOL_CAMPUS_LOCATIONS: Record<SchoolStudent, readonly string[]> = schoolData.campusLocations;

const DUTY_LOVE_CHANGES: Record<SchoolStudent, Record<SchoolDutyOutcome, number>> = schoolData.dutyLoveChanges;

const DUTY_STANDING_CHANGES: Record<SchoolStudent, Record<SchoolDutyOutcome, readonly [number, number, number]>> = {
  Robin: { enforce: [-1, 2, 0], mediate: [2, 0, -1], pressure: [-3, -1, 3], overlook: [0, -1, 1], inviteAccepted: [0, -1, 3], inviteRefused: [-1, 0, 1] },
  Sydney: { enforce: [0, 2, 0], mediate: [2, 0, -1], pressure: [-2, -1, 3], overlook: [0, -1, 1], inviteAccepted: [-1, -1, 3], inviteRefused: [-1, 0, 1] },
  Kylar: { enforce: [-2, 2, 0], mediate: [2, 0, -1], pressure: [-3, -1, 3], overlook: [0, -1, 1], inviteAccepted: [0, -1, 3], inviteRefused: [-2, 0, 1] },
  Whitney: { enforce: [1, 2, 0], mediate: [1, 0, -1], pressure: [-2, -1, 3], overlook: [-1, -1, 1], inviteAccepted: [0, -2, 3], inviteRefused: [-1, 0, 1] }
};

class School {
  public readonly policies = DRESS_POLICIES;
  public readonly policyRequirements = POLICY_REQUIREMENTS;

  private get state(): SchoolState {
    return V.LifeSimulation.school as SchoolState;
  }

  /** 以原版暂存衣物为准，避免存档中的提示标记失步后无法取衣。 */
  public get storedClothes(): boolean {
    return setup.clothingLayer.all.some((slot: string) => V.store[slot]?.some((item: { location?: string }) => item.location === 'lifeSimulationSchool'));
  }

  /** 上课日存放满一小时后，每天只检定一次，百分之一概率丢失一件完整衣物。 */
  public checkLocker(): void {
    if (!Time.schoolDay || Time.hour < 9 || Time.hour >= 17 || V.replayScene || V.statFreeze || !this.storedClothes) return;
    const state = this.state;
    if (!state.locker_stored_at) {
      state.locker_stored_at = Time.date.timeStamp;
      return;
    }
    if (state.locker_checked_day === Time.days || state.locker_missing || Time.date.timeStamp - state.locker_stored_at < 3600) return;
    state.locker_checked_day = Time.days;
    if (Random.current.roll(1, 100) !== 1) return;
    type StoredItem = { name: string; cn_name?: string; cn_name_cap?: string; location: string; temp?: number; outfitPrimary?: Record<string, string>; outfitSecondary?: [string, string] };
    const candidates = (setup.clothingLayer.all as string[]).flatMap(slot =>
      ((V.store[slot] as StoredItem[] | undefined) ?? [])
        .filter(item => item.location === 'lifeSimulationSchool' && item.name !== 'naked' && !item.temp && !item.outfitSecondary)
        .map(item => ({ slot, item }))
    );
    if (!candidates.length) return;
    const { slot, item } = candidates[Random.current.roll(0, candidates.length - 1)];
    for (const [part, name] of Object.entries({ ...item.outfitPrimary, [slot]: item.name })) {
      const stored = V.store[part] as StoredItem[];
      const index = stored.findIndex(piece => piece.location === 'lifeSimulationSchool' && piece.name === name && (part === slot || piece.outfitSecondary?.[0] === slot));
      if (index >= 0) stored.splice(index, 1);
    }
    state.locker_thefts++;
    state.locker_missing = { name: item.name, cn_name: item.cn_name_cap ?? item.cn_name ?? item.name };
    state.clothes_stored = this.storedClothes;
  }

  /** 当前穿着是否满足已生效的着装政策。政策为 uniform 时沿用原版判定。 */
  public meetsDressCode(vanillaAccepted: boolean): boolean {
    const policy = V.LifeSimulation?.school?.dress?.active as SchoolDressPolicy | undefined;
    if (!policy || policy === 'uniform' || !['school', 'school_rear_courtyard', 'pool'].includes(V.location)) return vanillaAccepted;

    const worn = V.worn as Record<string, { name?: string; type?: string[] } | undefined>;
    const dressed = (slot: string) => worn?.[slot]?.name !== undefined && worn[slot]?.name !== 'naked';
    const overalls = worn?.lower?.type?.includes('overalls') === true;

    if (policy === 'free') return overalls || (dressed('upper') && dressed('lower'));
    if (policy === 'revealing') return overalls || ['upper', 'lower', 'under_upper', 'under_lower'].some(dressed);
    if (this.requiresNudity) return ['upper', 'lower', 'under_upper', 'under_lower'].every(slot => worn?.[slot]?.name === 'naked');
    return this.allowsNudity || vanillaAccepted;
  }

  public selectPolicy(policy: SchoolDressPolicy): boolean {
    const index = DRESS_POLICIES.indexOf(policy);
    if (
      this.state.role !== 'president' ||
      this.state.dress.proposal !== null ||
      this.state.dress.trial_until !== 0 ||
      index < 0 ||
      index > DRESS_POLICIES.indexOf(this.state.dress.highest) ||
      this.state.dress.active === policy
    )
      return false;
    this.state.dress.active = policy;
    this.state.dress.previous = policy;
    return true;
  }

  public get requiresNudity(): boolean {
    if (!Time.schoolDay || Time.hour < 7 || Time.hour >= 17) return false;
    if (['earlynoschool', 'latenoschool', 'daynoschool'].includes(V.schoolstate)) return false;
    return this.state.dress.active === 'mandatoryNudity' || (this.state.dress.active === 'nudeDay' && Time.weekDay === 6);
  }

  public get allowsNudity(): boolean {
    return (
      ['school', 'school_rear_courtyard', 'pool'].includes(V.location) &&
      this.councilOpen &&
      !['earlynoschool', 'latenoschool', 'daynoschool'].includes(V.schoolstate) &&
      DRESS_POLICIES.indexOf(this.state.dress.active) >= DRESS_POLICIES.indexOf('optionalNudity')
    );
  }

  public get canRequestAttendanceExemption(): boolean {
    const topMarks = V.schooltrait >= 4 && V.sciencetrait >= 4 && V.mathstrait >= 4 && V.englishtrait >= 4 && V.historytrait >= 4;
    return !(this.state.attendance_exempt || this.state.leighton_approval_day >= 0 || !topMarks || (C.npc.Leighton.love < 10 && V.headblackmailed !== 1));
  }

  public get canSignAttendanceExemption(): boolean {
    return !(this.state.attendance_exempt || this.state.bailey_signed || this.state.leighton_approval_day < 0 || (!V.Romance?.robin?.bailey_defeated && V.baileypaychain < 3));
  }

  public get canGrantAttendanceExemption(): boolean {
    return !(this.state.attendance_exempt || this.state.leighton_approval_day < 0 || !this.state.bailey_signed);
  }

  /** 同次调查沿用出发时的同行记录，仍排除失踪、受伤与收容。 */
  public get historyAssistantAvailable(): boolean {
    return this.historyAssistantAvailableAt(V);
  }

  private historyAssistantAvailableAt(saved: typeof V): boolean {
    const robin = saved === V ? C.npc.Robin : saved.NPCName?.[saved.NPCNameList?.indexOf('Robin') ?? -1];
    return (
      Boolean(saved.LifeSimulation?.history_project?.companion) &&
      robin?.init === 1 &&
      robin.state === 'active' &&
      !saved.robinmissing &&
      saved.robin?.timer?.hurt === 0 &&
      saved.Romance?.robin?.asylum?.status !== 'admitted'
    );
  }

  private historyLakeRouteAt(saved: typeof V): NonNullable<HistoryProjectState['lake_route']> {
    if (!this.historyAssistantAvailableAt(saved)) return 'solo';
    const project = saved.LifeSimulation.history_project;
    return project.kylar === 'sabotage' && project.kylar_street && !project.kylar_prepared ? 'detour' : 'robin';
  }

  public recordHistoryLakeDescent(): NonNullable<HistoryProjectState['lake_route']> {
    const project = V.LifeSimulation.history_project;
    delete project.lake_returned_with_robin;
    return (project.lake_route = this.historyLakeRouteAt(V));
  }

  public get historyLakeRoute(): HistoryProjectState['lake_route'] {
    const route = V.LifeSimulation.history_project.lake_route;
    if (route) return route;
    // 旧版潜水中的存档只在能找到当时的下潜段落时恢复路线，不能从上岸时的状态倒推。
    const { State } = maplebirch.SugarCube;
    for (let index = State.activeIndex - 1; index >= 0; index--) {
      const { title, variables } = State.history[index];
      if (!title.startsWith('Deadwood Reblooms History Project Lake ')) break;
      if (title === 'Deadwood Reblooms History Project Lake Descent') return this.historyLakeRouteAt(variables as typeof V);
    }
    return undefined;
  }

  public get lakeSketch() {
    const project = V.LifeSimulation.history_project;
    if (project.status === 'ongoing' && project.lake_notes_at && Time.days < project.deadline && !V.replayScene && !V.statFreeze && !V.frozenValues) {
      return project.lake_sketch ?? 'delivered';
    }
  }

  public learnLakeSketch(stage: 'mentioned' | 'explained'): boolean {
    if (this.lakeSketch !== (stage === 'mentioned' ? 'delivered' : 'seen')) return false;
    const project = V.LifeSimulation.history_project;
    project.lake_sketch = stage;
    // 午休之前的段落重演时，草图和短信都要等到午休才出现。
    const saved = (maplebirch.SugarCube.State.current?.variables.LifeSimulation as typeof V.LifeSimulation | undefined)?.history_project;
    if (saved && saved.lake_notes_at === project.lake_notes_at) saved.lake_sketch = stage;
    return true;
  }

  /** 两位老师在上课日的午休交接。睡过中午或一次跨过周末也按同一时刻结算。 */
  public deliverLakeNotes(from: DateTime): void {
    const project = V.LifeSimulation?.history_project;
    if (project?.status !== 'ongoing' || project.lake_notes_at || V.replayScene || V.statFreeze || V.frozenValues) return;
    if ([C.npc.Mason, C.npc.Winter].some(npc => npc.state && npc.state !== 'active')) return;
    const lunch = new DateTime(from.year, from.month, from.day, 12);
    if (lunch.timeStamp <= from.timeStamp) lunch.addDays(1);
    const until = Math.min(Time.date.timeStamp, Time.startDate.addDays(project.deadline).timeStamp);
    for (; lunch.timeStamp <= until; lunch.addDays(1)) {
      if (Time.isSchoolDay(lunch)) {
        project.lake_notes_at = lunch.timeStamp;
        const phone = maplebirch.get('Equipment')?.phone;
        if (Time.days < project.deadline && phone?.owned && phone.has('Mason')) {
          phone.sms.add('Mason', { topic: 'shore_sketch', sent_at: lunch.timeStamp, unread: true });
        }
        return;
      }
    }
  }

  public get canSupplyDrinks(): boolean {
    return (
      this.state.role !== 'student' &&
      V.Romance?.robin?.shop === true &&
      V.Romance.robin.shop_stock > 0 &&
      V.Romance.robin.school_drinks_day !== Time.days &&
      !!maplebirch.get('Romance')?.robin.shop.partnership.state.agreed &&
      !V.statFreeze &&
      !V.replayScene &&
      !V.frozenValues
    );
  }

  public organiseSchoolDrinks(): boolean {
    if (!this.canSupplyDrinks || !maplebirch.get('Romance')?.robin.shop.partnership.receive(2000)) return false;
    V.Romance.robin.shop_stock -= 1;
    V.Romance.robin.school_drinks_day = Time.days;
    this.adjustStanding(3, 1);
    return true;
  }

  public organiseStudySession(prepared: boolean): boolean {
    if (this.state.role === 'student' || this.state.study_session_day === Time.days) return false;
    this.state.study_session_day = Time.days;
    this.adjustStanding(prepared ? 3 : 1, prepared ? 2 : 0, 0);
    return true;
  }

  public appointPrefect(pressure = false): boolean {
    if (!this.canRequestPrefect) return false;
    if (pressure ? V.headblackmailed !== 1 : C.npc.Leighton.love < 10) return false;
    this.state.role = 'prefect';
    if (pressure) this.adjustStanding(-2, -4, 6);
    else this.adjustStanding(2, 4);
    return true;
  }

  public get canRequestPrefect(): boolean {
    return this.state.role === 'student' && V.delinquency < 10 && V.cool >= 160;
  }

  public get councilOpen(): boolean {
    return Time.schoolDay && Time.hour >= 7 && Time.hour < 17;
  }

  public get councilGuest(): SchoolStudent | null {
    if (!this.councilOpen || (Time.hour >= 9 && Time.hour !== 12 && Time.hour < 15)) return null;
    const students = SCHOOL_STUDENT_ROSTER.filter(student => this.isStudentAvailable(student));
    return students.length ? students[Time.days % students.length] : null;
  }

  public get canPrivateMeeting(): boolean {
    const guest = this.councilGuest;
    if (!guest || !this.councilOpen || this.state.role === 'student') return false;
    if (V.combat === 1 || V.statFreeze) return false;
    if (this.state.council.private_day === Time.days) return false;
    return C.npc[guest]?.init === 1 && (C.npc[guest].love ?? 0) >= 30 && (C.npc[guest].trauma ?? 0) < 60 && window.isLoveInterest(guest);
  }

  public recordPrivateMeeting(guest: SchoolStudent): boolean {
    if (!this.canPrivateMeeting || this.councilGuest !== guest) return false;
    this.state.council.private_day = Time.days;
    this.state.council.private_with = guest;
    return true;
  }

  public get canDelegate(): boolean {
    return (
      this.councilOpen && Time.hour < 9 && this.state.role === 'president' && this.state.duties.last_day !== Time.days && this.state.duties.target === null && this.state.council.work_day !== Time.days
    );
  }

  public resolveCouncil(choice: SchoolState['council']['work']): boolean {
    if (!choice || !this.councilOpen || V.location !== 'school' || V.combat === 1 || V.statFreeze || this.state.council.work_day === Time.days) return false;
    if (choice !== 'records' && this.state.role === 'student') return false;
    switch (choice) {
      case 'records':
        this.adjustStanding(1, 1);
        break;
      case 'mediate':
        this.adjustStanding(3, 1);
        break;
      case 'enforce':
        this.adjustStanding(-2, 2);
        break;
      case 'delegate':
        if (!this.canDelegate) return false;
        this.state.duties.last_day = Time.days;
        this.adjustStanding(0, 1);
        break;
      default:
        return false;
    }
    this.state.council.work_day = Time.days;
    this.state.council.work = choice;
    return true;
  }

  public get canAppointPresident(): boolean {
    return this.state.role === 'prefect' && this.state.duties.completed >= 5 && this.state.student_support >= 25 && this.state.staff_support >= 25;
  }

  public appointPresident(): boolean {
    if (!this.canAppointPresident) return false;
    this.state.role = 'president';
    this.adjustStanding(3, 3);
    return true;
  }

  public get canPerformDuty(): boolean {
    return (
      this.state.role !== 'student' &&
      Time.schoolDay &&
      Time.hour >= 7 &&
      Time.hour < 9 &&
      this.state.duties.last_day !== Time.days &&
      SCHOOL_STUDENT_ROSTER.some(student => this.isStudentAvailable(student))
    );
  }

  public startDuty(): SchoolStudent | null {
    if (!this.canPerformDuty) return null;
    if (this.state.duties.target && this.isStudentAvailable(this.state.duties.target)) return this.state.duties.target;
    // 同一天固定同一目标，避免反复打开页面就能刷到更有利的学生。
    const available = SCHOOL_STUDENT_ROSTER.filter(student => this.isStudentAvailable(student));
    this.state.duties.target = available.length ? available[Time.days % available.length] : null;
    return this.state.duties.target;
  }

  public get canInviteStudent(): boolean {
    const student = this.state.duties.target;
    return this.canPerformDuty && student !== null && this.isStudentAvailable(student) && window.hasSexStat('promiscuity', 3);
  }

  public finishDuty(outcome: SchoolDutyOutcome): boolean {
    const target = this.state.duties.target;
    if (!this.canPerformDuty || !target || !this.isStudentAvailable(target) || !['enforce', 'mediate', 'pressure', 'overlook', 'inviteAccepted', 'inviteRefused'].includes(outcome)) return false;

    // 私下谈话的好感结算随各人的亲近或受伤状态变化。
    let loveChange = DUTY_LOVE_CHANGES[target][outcome];
    if (outcome === 'mediate') {
      if (target === 'Robin' && C.npc.Robin.trauma >= 20) loveChange = 1;
      if (target === 'Sydney' && C.npc.Sydney.love >= 40 && C.npc.Sydney.corruption >= 30 && C.npc.Sydney.purity < 50) loveChange = 2;
      if (target === 'Kylar' && C.npc.Kylar.rage >= 60) loveChange = 1;
      if (target === 'Whitney' && (C.npc.Whitney.love >= 25 || V.whitneyromance === 1)) loveChange = 1;
    }
    if (outcome === 'pressure') {
      if (target === 'Robin' && C.npc.Robin.trauma >= 20) loveChange = -4;
      if (target === 'Sydney' && C.npc.Sydney.purity >= 50) loveChange = -3;
      if (target === 'Kylar' && C.npc.Kylar.rage >= 60) loveChange = -4;
      if (target === 'Whitney' && (C.npc.Whitney.love >= 25 || V.whitneyromance === 1)) loveChange = -4;
    }

    this.adjustStanding(...DUTY_STANDING_CHANGES[target][outcome]);

    this.state.duties.completed += 1;
    this.state.duties.last_day = Time.days;
    const npc = C.npc?.[target];
    if (npc) npc.love = Math.clamp((npc.love ?? 0) + loveChange, 0, target === 'Whitney' ? 30 : target === 'Sydney' ? 150 : 100);
    this.state.duties.target = null;
    return true;
  }

  public inviteStudent(): 'accepted' | 'refused' | 'unavailable' {
    const student = this.state.duties.target;
    if (!this.canInviteStudent || !student) return 'unavailable';

    // 校门口的私人邀约由关系与人物状态决定，满级特质保证的是战斗中的 Ask 请求。
    const accepted = (() => {
      switch (student) {
        case 'Robin':
          return C.npc.Robin.love >= 40 && C.npc.Robin.trauma < 20;
        case 'Sydney':
          return C.npc.Sydney.love >= 40 && C.npc.Sydney.corruption >= 30 && C.npc.Sydney.purity < 50;
        case 'Kylar':
          return C.npc.Kylar.love >= 30 && C.npc.Kylar.rage < 60;
        case 'Whitney':
          return C.npc.Whitney.love >= 25 || V.whitneyromance === 1;
      }
    })();

    if (!this.finishDuty(accepted ? 'inviteAccepted' : 'inviteRefused')) return 'unavailable';
    this.state.duties.encounter = accepted ? student : null;
    return accepted ? 'accepted' : 'refused';
  }

  public get canProposePolicy(): boolean {
    return this.state.role === 'president' && this.nextPolicy !== undefined && this.state.dress.proposal === null && this.state.dress.trial_until === 0 && Time.days >= this.state.dress.cooldown_until;
  }

  private get nextPolicy(): SchoolDressPolicy | undefined {
    return DRESS_POLICIES[DRESS_POLICIES.indexOf(this.state.dress.highest) + 1];
  }

  public proposePolicy(): boolean {
    const next = this.nextPolicy;
    if (!this.canProposePolicy || !next) return false;
    this.state.dress.proposal = next;
    return true;
  }

  public prefersRevealingOutfit(student: SchoolStudent): boolean {
    if (student === 'Whitney') return true;
    return student === 'Sydney' && this.isStudentAvailable(student) && (C.npc.Sydney.corruption ?? 0) >= 30 && (C.npc.Sydney.purity ?? 0) < 50;
  }

  public canApprovePolicy(route: Exclude<SchoolApprovalRoute, 'none'>): boolean {
    const policy = this.state.dress.proposal;
    if (!policy) return false;

    const requirement = this.policyRequirements[policy];
    if (this.state.corruption < requirement.corruption || V.world_corruption_soft < requirement.corruption) return false;

    switch (route) {
      case 'formal':
        return this.state.staff_support >= requirement.staff_support && C.npc.Leighton.love >= requirement.leightonLove;
      case 'petition':
        return this.state.student_support >= requirement.student_support + 10;
      case 'pressure':
        return V.headdrive === 1 || V.headblackmailed === 1;
    }
  }

  public approvePolicy(route: Exclude<SchoolApprovalRoute, 'none'>): boolean {
    const policy = this.state.dress.proposal;
    if (!policy || !this.canApprovePolicy(route)) return false;

    // 提案通过只开启七天试行，期满才由 reviewPolicy 决定保留还是回滚。
    this.state.dress.previous = this.state.dress.active;
    this.state.dress.active = policy;
    this.state.dress.proposal = null;
    this.state.dress.route = route;
    this.state.dress.trial_until = Time.days + 7;

    if (route === 'formal') this.adjustStanding(0, 1, -1);
    if (route === 'petition') this.adjustStanding(2, -1, 0);
    if (route === 'pressure') this.adjustStanding(-2, -2, 5);
    return true;
  }

  public get canReviewPolicy(): boolean {
    return this.state.dress.trial_until > 0 && Time.days >= this.state.dress.trial_until;
  }

  public get canKeepPolicy(): boolean {
    const requirement = this.policyRequirements[this.state.dress.active];
    return this.canReviewPolicy && this.state.student_support >= Math.max(0, requirement.student_support - 10) && this.state.staff_support >= Math.max(0, requirement.staff_support - 10);
  }

  public reviewPolicy(keep: boolean): boolean {
    if (!this.canReviewPolicy || (keep && !this.canKeepPolicy)) return false;

    if (keep) {
      this.state.dress.highest = this.state.dress.active;
    } else {
      this.state.dress.active = this.state.dress.previous;
      this.state.dress.cooldown_until = Time.days + 3;
    }

    this.state.dress.previous = this.state.dress.active;
    this.state.dress.route = 'none';
    this.state.dress.trial_until = 0;
    return true;
  }

  private isStudentAvailable(student: SchoolStudent): boolean {
    const npc = C.npc?.[student];
    if (npc?.init !== 1 || ['prison', 'pillory', 'dungeon'].includes(npc.state)) return false;
    // 人物出勤由原版日程决定，与侧栏立绘开关无关。
    if (student === 'Robin') return !V.robinmissing && V.robin.timer.hurt === 0 && V.Romance?.robin?.asylum?.status !== 'admitted' && window.getRobinLocation() === 'school';
    if (student === 'Sydney' && (V.daily.sydney?.punish === 1 || (V.sydney_location_override && V.replayScene))) return false;
    switch (student) {
      case 'Kylar':
        if (Time.schoolDay && Time.hour >= 7 && Time.hour < 9) return true;
        return SCHOOL_CAMPUS_LOCATIONS.Kylar.includes(window.getKylarLocation().area);
      case 'Sydney':
        window.sydneySchedule?.();
        // late 只表示晨间尚未到校，原版当天午后仍会正常到校。
        return T.sydney_location !== 'late' && SCHOOL_CAMPUS_LOCATIONS.Sydney.includes(T.sydney_location ?? '');
      case 'Whitney':
        return Time.schoolDay && Time.hour >= 7 && Time.hour < 17;
    }
  }

  private adjustStanding(student_support: number, staff_support: number, corruption = 0): void {
    const previous: [number, number, number] = [this.state.student_support, this.state.staff_support, this.state.corruption];
    this.state.student_support = Math.clamp(previous[0] + student_support, 0, 100);
    this.state.staff_support = Math.clamp(previous[1] + staff_support, 0, 100);
    this.state.corruption = Math.clamp(previous[2] + corruption, 0, 100);
    this.state.feedback = [this.state.student_support - previous[0], this.state.staff_support - previous[1], this.state.corruption - previous[2]];
  }

  /** 在原版每次每日学校结算后豁免新增旷课，保留实际出勤消除旧记录的收益。 */
  public attendance(settle: () => void): void {
    if (!this.state.attendance_exempt) {
      settle();
      return;
    }
    const total = V.lessonmissed;
    const subjects = { ...V.schoolLessonsMissed };
    settle();
    V.lessonmissed = Math.min(V.lessonmissed, total);
    V.lessonmissedtext = 0;
    Object.assign(V.schoolLessonsMissed, subjects);
  }
}

export default School;
