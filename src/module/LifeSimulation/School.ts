import schoolData from '../../assets/LifeSimulation/school.json';
import DressCode, { type SchoolDressPolicy } from './School/DressCode';
import Locker from './School/Locker';
import Grades from './School/Grades';
import Attendance from './School/Attendance';
import Exhibition from './School/Exhibition';

type SchoolRole = 'student' | 'prefect' | 'president';

type SchoolDutyOutcome = 'enforce' | 'mediate' | 'pressure' | 'overlook' | 'invite_accepted' | 'invite_refused';

export type SchoolStudent = 'Robin' | 'Sydney' | 'Kylar' | 'Whitney';

export interface SchoolState {
  role: SchoolRole;
  subphase: string | number | null;
  distinctions: string[];
  science_unfair: boolean;
  attendance_exempt: boolean;
  study_session_day: number;
  swimming: { coached_day: number; requested_day: number };
  council: {
    work_day: number;
    work: 'records' | 'mediate' | 'enforce' | 'delegate' | null;
    rest_day: number;
    study_day: number;
    private_day: number;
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
    trial_until: number;
    cooldown_until: number;
  };
  locker_stored_at: number;
  locker_checked_day: number;
  locker_missing: { name: string; cn_name: string } | null;
}

export const SCHOOL_STUDENT_ROSTER: readonly SchoolStudent[] = ['Robin', 'Sydney', 'Kylar', 'Whitney'];

export const SCHOOL_CAMPUS_LOCATIONS: Record<SchoolStudent, readonly string[]> = schoolData.campus_locations;

class School {
  public readonly locker = new Locker();
  public readonly grades = new Grades();
  public readonly attendance = new Attendance();
  public readonly exhibition = new Exhibition();
  public readonly dressCode = new DressCode(this);

  public get canSupplyDrinks(): boolean {
    const robin = maplebirch.get('Romance')?.robin;
    const finance = maplebirch.get('Finance');
    return (
      V.LifeSimulation.school.role !== 'student' &&
      V.Romance?.robin?.shop === true &&
      !!robin &&
      maplebirch.npc.Schedule.get('Robin').location === 'shop' &&
      V.Romance.robin.shop_stock > 0 &&
      V.Romance.robin.school_drinks_day !== Time.days &&
      V.Romance.robin.investment.agreed &&
      robin.schedule.shop(new DateTime(Time.date).addMinutes(19)) &&
      !!finance &&
      V.Finance.bank.opened &&
      V.Finance.bank.debit_card &&
      finance.availableBank >= 2000
    );
  }

  public supplyDrinks(): boolean {
    const finance = maplebirch.get('Finance');
    if (!this.canSupplyDrinks || finance?.payFromBankPennies(2000) !== 'ok') return false;
    if (!maplebirch.get('Romance')?.robin.shop.partnership.receive(2000)) {
      finance.creditBankPennies(2000);
      return false;
    }
    V.Romance.robin.shop_stock -= 1;
    V.Romance.robin.school_drinks_day = Time.days;
    this.adjustStanding(3, 1);
    return true;
  }

  public organiseStudySession(prepared: boolean): boolean {
    const school = V.LifeSimulation.school;
    if (school.role === 'student' || school.study_session_day === Time.days) return false;
    school.study_session_day = Time.days;
    this.adjustStanding(prepared ? 3 : 1, prepared ? 2 : 0, 0);
    return true;
  }

  public appointPrefect(pressure = false): boolean {
    if (!this.canRequestPrefect) return false;
    if (pressure ? !Memories.Leighton.has('pcBlackmailedWithDarrylPhotos') : C.npc.Leighton.love < 10) return false;
    V.LifeSimulation.school.role = 'prefect';
    if (pressure) this.adjustStanding(-2, -4, 6);
    else this.adjustStanding(2, 4);
    return true;
  }

  public get canRequestPrefect(): boolean {
    return V.LifeSimulation.school.role === 'student' && V.delinquency < 10 && V.cool >= 160;
  }

  public get councilOpen(): boolean {
    return maplebirch.get('LifeSimulation')!.testing || (Time.schoolDay && Time.hour >= 7 && Time.hour < 17);
  }

  public get guest(): SchoolStudent | null {
    if (!this.councilOpen || (Time.hour >= 9 && Time.hour !== 12 && Time.hour < 15)) return null;
    const students = SCHOOL_STUDENT_ROSTER.filter(student => this.present(student));
    return students.length ? students[Time.days % students.length] : null;
  }

  public canStay(guest: SchoolStudent | null): boolean {
    const school = V.LifeSimulation.school;
    if (!guest || school.role === 'student' || school.council.private_day === Time.days || V.combat || V.statFreeze || V.replayScene) return false;
    if ([8, 12, 16].includes(Time.hour) && Time.minute >= 40) return false;
    return C.npc[guest].love >= 30 && (C.npc[guest].trauma ?? 0) < 60 && window.isLoveInterest(guest);
  }

  public get canDelegate(): boolean {
    const school = V.LifeSimulation.school;
    return this.councilOpen && Time.hour < 9 && school.role === 'president' && school.duties.last_day !== Time.days && school.duties.target === null && school.council.work_day !== Time.days;
  }

  public resolveCouncil(choice: SchoolState['council']['work']): boolean {
    const school = V.LifeSimulation.school;
    if (!choice || !this.councilOpen || V.location !== 'school' || V.combat === 1 || V.statFreeze || school.council.work_day === Time.days) return false;
    if (choice !== 'records' && school.role === 'student') return false;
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
        school.duties.last_day = Time.days;
        this.adjustStanding(0, 1);
        break;
      default:
        return false;
    }
    school.council.work_day = Time.days;
    school.council.work = choice;
    return true;
  }

  public get canAppointPresident(): boolean {
    const school = V.LifeSimulation.school;
    return school.role === 'prefect' && school.duties.completed >= 5 && school.student_support >= 25 && school.staff_support >= 25;
  }

  public appointPresident(): boolean {
    if (!this.canAppointPresident) return false;
    V.LifeSimulation.school.role = 'president';
    this.adjustStanding(3, 3);
    return true;
  }

  public get canPerformDuty(): boolean {
    const school = V.LifeSimulation.school;
    return (
      school.role !== 'student' &&
      (maplebirch.get('LifeSimulation')!.testing || (Time.schoolDay && Time.hour >= 7 && Time.hour < 9)) &&
      school.duties.last_day !== Time.days &&
      SCHOOL_STUDENT_ROSTER.some(student => this.present(student))
    );
  }

  public startDuty(): SchoolStudent | null {
    const school = V.LifeSimulation.school;
    if (!this.canPerformDuty) return null;
    if (school.duties.target && this.present(school.duties.target)) return school.duties.target;
    // 同一天固定同一目标，避免反复打开页面就能刷到更有利的学生。
    const available = SCHOOL_STUDENT_ROSTER.filter(student => this.present(student));
    school.duties.target = available.length ? available[Time.days % available.length] : null;
    return school.duties.target;
  }

  public get canInviteStudent(): boolean {
    const student = V.LifeSimulation.school.duties.target;
    return this.canPerformDuty && student !== null && this.present(student) && window.hasSexStat('promiscuity', 3);
  }

  public finishDuty(outcome: SchoolDutyOutcome): boolean {
    const school = V.LifeSimulation.school;
    const target = school.duties.target;
    if (!this.canPerformDuty || !target || !this.present(target)) return false;
    const effect = schoolData.duty_effects[target][outcome];

    // 私下谈话的好感结算随各人的亲近或受伤状态变化。
    let loveChange = effect.love;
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

    this.adjustStanding(effect.student_support, effect.staff_support, effect.corruption);

    school.duties.completed += 1;
    school.duties.last_day = Time.days;
    if (loveChange) maplebirch.SugarCube.Wikifier.wikifyEval(`<<npcincr ${target} love ${loveChange}>>`);
    school.duties.target = null;
    return true;
  }

  public inviteStudent(): 'accepted' | 'refused' | 'unavailable' {
    const school = V.LifeSimulation.school;
    const student = school.duties.target;
    if (!this.canInviteStudent || !student) return 'unavailable';

    const accepted = this.acceptsInvite(student);
    if (!this.finishDuty(accepted ? 'invite_accepted' : 'invite_refused')) return 'unavailable';
    school.duties.encounter = accepted ? student : null;
    return accepted ? 'accepted' : 'refused';
  }

  private acceptsInvite(student: SchoolStudent): boolean {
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
  }

  public prefersRevealingOutfit(student: SchoolStudent): boolean {
    if (student === 'Whitney') return true;
    return student === 'Sydney' && this.present(student) && (C.npc.Sydney.corruption ?? 0) >= 30 && (C.npc.Sydney.purity ?? 0) < 50;
  }

  public present(student: SchoolStudent): boolean {
    if (maplebirch.get('LifeSimulation')!.testing) return true;
    const npc = C.npc?.[student];
    if (npc?.init !== 1 || ['prison', 'pillory', 'dungeon'].includes(npc.state)) return false;
    // 人物出勤由原版日程决定，与侧栏立绘开关无关。
    if (student === 'Robin') return V.robin.punishment.current === 'none' && V.robin.hurt.daysLeft === 0 && maplebirch.npc.Schedule.get('Robin').location === 'school';
    if (student === 'Sydney' && (V.daily.sydney?.punish === 1 || (V.sydney_location_override && V.replayScene))) return false;
    switch (student) {
      case 'Kylar':
        if (Time.schoolDay && Time.hour >= 7 && Time.hour < 9) return true;
        return SCHOOL_CAMPUS_LOCATIONS.Kylar.includes(maplebirch.npc.Schedule.get('Kylar').location);
      case 'Sydney': {
        sydneySchedule();
        const { location } = maplebirch.npc.Schedule.get('Sydney').current;
        // late 只表示晨间尚未到校，原版当天午后仍会正常到校。
        return location !== 'late' && SCHOOL_CAMPUS_LOCATIONS.Sydney.includes(location);
      }
      case 'Whitney':
        return this.councilOpen;
    }
  }

  public adjustStanding(student_support: number, staff_support: number, corruption = 0): void {
    const school = V.LifeSimulation.school;
    const previous: [number, number, number] = [school.student_support, school.staff_support, school.corruption];
    school.student_support = Math.clamp(previous[0] + student_support, 0, 100);
    school.staff_support = Math.clamp(previous[1] + staff_support, 0, 100);
    school.corruption = Math.clamp(previous[2] + corruption, 0, 100);
    school.feedback = [school.student_support - previous[0], school.staff_support - previous[1], school.corruption - previous[2]];
  }
}

export default School;
