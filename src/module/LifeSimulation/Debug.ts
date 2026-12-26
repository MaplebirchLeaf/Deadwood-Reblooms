import Debug from '../DeadwoodReblooms/Debug';
import type LifeSimulation from '../LifeSimulation';
import { SCHOOL_STUDENT_ROSTER } from './School';

export default function preview(this: LifeSimulation, scene: string): string | undefined {
  if (scene === 'journal') {
    const sample = structuredClone(this.defaults.state);
    sample.school.role = 'prefect';
    sample.school.duties.completed = 3;
    sample.school.leighton_approval_day = Time.days;
    sample.school.bailey_signed = true;
    Object.assign(sample.history_project, { status: 'ongoing', deadline: Time.days + 4, assistant: true, archive: 30, museum: 30 });
    sample.pool_party.companions = [...SCHOOL_STUDENT_ROSTER];
    Debug.journal('<<deadwood-reblooms-school-journal>><<deadwood-reblooms-history-journal>><<deadwood-reblooms-pool-party-journal $LifeSimulation.pool_party.companions>>', {
      LifeSimulation: sample,
      schoolNightPoolParty: 1
    });
    return;
  }
  Debug.stop();
  if (scene === 'traits') {
    V.LifeSimulation.symbiosis_granted = true;
    const { school, history_project } = V.LifeSimulation;
    if (school.role === 'student') {
      school.role = 'president';
      school.duties.completed = Math.max(school.duties.completed, 5);
      school.student_support = Math.max(school.student_support, 25);
      school.staff_support = Math.max(school.staff_support, 25);
    }
    school.attendance_exempt = true;
    history_project.status = 'won';
    history_project.final = Math.max(history_project.final, 90);
    return;
  }
  if (scene === 'symbiosis') {
    Debug.start('Symbiosis', /^The Pod$/);
    V.molestationstart = 1;
    return 'The Pod';
  }
  const original = V.LifeSimulation;
  const history = ['history', 'snake', 'lake', 'opening', 'late'].includes(scene);
  const memories = history ? clone(V.maplebirch.npc) : null;
  const actors = history ? clone({ Robin: C.npc.Robin, Kylar: C.npc.Kylar, Winter: C.npc.Winter }) : null;
  const stats = history
    ? clone({
        phase: V.phase,
        englishSuccess: V.englishSuccess,
        physiqueSuccess: V.physiqueSuccess,
        skulduggerydifficulty: V.skulduggerydifficulty,
        skulduggerysuccess: V.skulduggerysuccess,
        history_exam: V.history_exam,
        english_exam: V.english_exam,
        english_star: V.english_star,
        delinquency: V.delinquency,
        stress: V.stress,
        stressgain: V.stressgain,
        stresssaved: V.stresssaved,
        trauma: V.trauma,
        willpower: V.willpower,
        hallucinogen: V.hallucinogen
      })
    : null;
  V.LifeSimulation = structuredClone(original);
  Debug.start('LifeSimulation', /^Deadwood Reblooms (?:Life Simulation |Body Growth |School |History Project )/, () => {
    V.LifeSimulation = original;
    if (memories) V.maplebirch.npc = memories;
    if (actors) for (const [name, npc] of Object.entries(actors)) Object.assign(C.npc[name], npc);
    if (stats) Object.assign(V, stats);
  });
  if (scene === 'gym') {
    this.gym.activate('week');
    V.LifeSimulation.gym.training_days = [3, 2, 1].map(days => this.gym.day - days);
    V.LifeSimulation.gym.sessions_today = 0;
    return 'Deadwood Reblooms Life Simulation Gym Floor';
  }
  if (history) {
    maplebirch.npc.memory('Robin').delete('deadwood-reblooms:lakeSignal');
    const project = structuredClone(this.defaults.state.history_project);
    V.LifeSimulation.history_project = project;
    project.source = scene === 'snake' ? 'paintingsnake' : 'paintingward';
    if (scene === 'late') {
      this.school.exhibition.begin(false);
      project.deadline = Time.days;
      return 'Deadwood Reblooms History Project Deadline';
    }
    if (scene === 'lake') {
      this.school.exhibition.begin(true);
      Object.assign(project, { archive: 30, museum: 30, companion: true });
      return 'Deadwood Reblooms History Project Lake Preparation';
    }
    if (scene === 'opening') {
      this.school.exhibition.begin(true);
      Object.assign(project, { archive: 30, museum: 30, companion: true, kylar_street: true, kylar_prepared: true, lake_route: 'robin', ruin: 2, recovery: 'recorded' });
      return 'Deadwood Reblooms History Project Draft';
    }
    return 'Deadwood Reblooms History Project Lesson';
  }
  const { school } = V.LifeSimulation;
  if (scene === 'duty' || scene === 'promotion') {
    school.role = 'prefect';
    school.student_support = school.staff_support = 40;
    Object.assign(school.duties, { completed: 5, last_day: -1, target: 'Whitney' });
    return scene === 'duty' ? 'Deadwood Reblooms Life Simulation Morning Duty' : 'Deadwood Reblooms Life Simulation President Appointment';
  }
  if (scene === 'policy') {
    school.role = 'president';
    school.student_support = school.staff_support = 60;
    Object.assign(school.dress, { active: 'uniform', highest: 'uniform', proposal: 'free', trial_until: 0, cooldown_until: 0 });
    return 'Deadwood Reblooms Life Simulation Dress Approval';
  }
  school.role = 'president';
  if (scene === 'review') {
    school.student_support = 80;
    school.staff_support = 60;
    Object.assign(school.dress, { active: 'mandatoryNudity', previous: 'nudeDay', highest: 'nudeDay', proposal: null, trial_until: Time.days || -1, cooldown_until: 0 });
    return 'Deadwood Reblooms Life Simulation Dress Review';
  }
  school.council.work_day = -1;
  return 'Deadwood Reblooms School Council';
}
