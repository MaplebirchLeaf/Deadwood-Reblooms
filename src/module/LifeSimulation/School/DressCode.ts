import type School from '../School';
import { policy_requirements as requirements } from '@/assets/LifeSimulation/school.json';

export type SchoolDressPolicy = keyof typeof requirements;
type Approval = 'formal' | 'petition' | 'pressure';
const policies = Object.keys(requirements) as SchoolDressPolicy[];

export default class DressCode {
  public constructor(private readonly school: School) {}

  /** 当前穿着是否满足已生效的着装政策。政策为 uniform 时沿用原版判定。 */
  public accepts(vanillaAccepted: boolean): boolean {
    const policy = V.LifeSimulation.school.dress.active;
    if (policy === 'uniform' || !['school', 'school_rear_courtyard', 'pool'].includes(V.location)) return vanillaAccepted;

    const worn = V.worn as Record<string, { name?: string; type?: string[] } | undefined>;
    const dressed = (slot: string) => worn?.[slot]?.name !== undefined && worn[slot]?.name !== 'naked';
    const overalls = worn?.lower?.type?.includes('overalls') === true;

    if (policy === 'free') return overalls || (dressed('upper') && dressed('lower'));
    if (policy === 'revealing') return overalls || ['upper', 'lower', 'under_upper', 'under_lower'].some(dressed);
    if (this.requiresNudity) return ['upper', 'lower', 'under_upper', 'under_lower'].every(slot => worn?.[slot]?.name === 'naked');
    return this.allowsNudity || vanillaAccepted;
  }

  public get requiresNudity(): boolean {
    const school = V.LifeSimulation.school;
    if (!Time.schoolDay || Time.hour < 7 || Time.hour >= 17) return false;
    if (['earlynoschool', 'latenoschool', 'daynoschool'].includes(V.schoolstate)) return false;
    return school.dress.active === 'mandatoryNudity' || (school.dress.active === 'nudeDay' && Time.weekDay === 6);
  }

  public get allowsNudity(): boolean {
    return (
      ['school', 'school_rear_courtyard', 'pool'].includes(V.location) &&
      this.school.councilOpen &&
      !['earlynoschool', 'latenoschool', 'daynoschool'].includes(V.schoolstate) &&
      ['optionalNudity', 'nudeDay', 'mandatoryNudity'].includes(V.LifeSimulation.school.dress.active)
    );
  }

  public get next(): SchoolDressPolicy | undefined {
    return policies[policies.indexOf(V.LifeSimulation.school.dress.highest) + 1];
  }

  public get choices(): SchoolDressPolicy[] {
    const { role, dress } = V.LifeSimulation.school;
    if (role !== 'president' || dress.proposal || dress.trial_until) return [];
    return policies.slice(0, policies.indexOf(dress.highest) + 1).filter(policy => policy !== dress.active);
  }

  public select(policy: SchoolDressPolicy): void {
    if (this.choices.includes(policy)) V.LifeSimulation.school.dress.active = policy;
  }

  public get canPropose(): boolean {
    const { role, dress } = V.LifeSimulation.school;
    return role === 'president' && !!this.next && !dress.proposal && !dress.trial_until && Time.days >= dress.cooldown_until;
  }

  public propose(): void {
    if (this.canPropose) V.LifeSimulation.school.dress.proposal = this.next!;
  }

  public requirements(policy: SchoolDressPolicy, review = false) {
    const { student_support, staff_support, corruption, leighton_love } = requirements[policy];
    return {
      students: student_support + (review ? -10 : 10),
      staff: staff_support - (review ? 10 : 0),
      corruption,
      love: leighton_love
    };
  }

  public get routes(): Approval[] {
    const { dress, corruption, staff_support, student_support } = V.LifeSimulation.school;
    if (!dress.proposal) return [];
    const need = this.requirements(dress.proposal);
    if (corruption < need.corruption || V.world_corruption_soft < need.corruption) return [];
    const routes: Approval[] = [];
    if (staff_support >= need.staff && C.npc.Leighton.love >= need.love) routes.push('formal');
    if (student_support >= need.students) routes.push('petition');
    if (Memories.Leighton.has('pcCopiedDarrylPhotos') || Memories.Leighton.has('pcBlackmailedWithDarrylPhotos')) routes.push('pressure');
    return routes;
  }

  public approve(route: Approval): boolean {
    const { dress } = V.LifeSimulation.school;
    if (!dress.proposal || !this.routes.includes(route)) return false;
    dress.previous = dress.active;
    dress.active = dress.proposal;
    dress.proposal = null;
    dress.trial_until = Time.days + 7;
    if (route === 'formal') this.school.adjustStanding(0, 1, -1);
    if (route === 'petition') this.school.adjustStanding(2, -1);
    if (route === 'pressure') this.school.adjustStanding(-2, -2, 5);
    return true;
  }

  public get canReview(): boolean {
    const { trial_until } = V.LifeSimulation.school.dress;
    return trial_until !== 0 && Time.days >= trial_until;
  }

  public get canKeep(): boolean {
    const { dress, student_support, staff_support } = V.LifeSimulation.school;
    const need = this.requirements(dress.active, true);
    return this.canReview && student_support >= need.students && staff_support >= need.staff;
  }

  public review(keep: boolean): void {
    if (!this.canReview || (keep && !this.canKeep)) return;
    const { dress } = V.LifeSimulation.school;
    if (keep) dress.highest = dress.active;
    else {
      dress.active = dress.previous;
      dress.cooldown_until = Time.days + 3;
    }
    dress.trial_until = 0;
  }
}
