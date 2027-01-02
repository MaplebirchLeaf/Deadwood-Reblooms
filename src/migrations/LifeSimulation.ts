import { renameNPC, renameWardrobe } from './Names';
import type { HistoryProjectState } from '@/module/LifeSimulation/School/Exhibition';

type OldProject = Omit<HistoryProjectState, 'available_day' | 'kylar_visit' | 'draft' | 'lake_route'> & {
  availableDay: number;
  kylarStreet: boolean;
  kylarPrepared: boolean;
  kylar: string;
  draft: number;
};

export function beforeFill(): void {
  const schoolDay = V.daily?.school;
  if (schoolDay?.deadwood_reblooms) {
    schoolDay.campus_encounters = { ...schoolDay.deadwood_reblooms, ...schoolDay.campus_encounters };
    delete schoolDay.deadwood_reblooms;
  }
  const life = V.LifeSimulation;
  if (!life || !('historyProject' in life)) return;

  // 2.5.8 用草稿分数区分史料与传说。凯拉尔的态度一直由是否邀请罗宾决定。
  const { availableDay, kylarStreet, kylarPrepared, draft, kylar: _kylar, ...project } = life.historyProject as OldProject;
  life.history_project ??= {
    ...project,
    available_day: availableDay,
    kylar_visit: kylarStreet ? (kylarPrepared ? 'checked' : 'met') : null,
    draft: draft === 25 ? 'records' : draft === 12 ? 'legend' : null,
    lake_route: null
  };
  delete life.historyProject;

  const { school, gym, body_growth } = life;
  for (const fields of [school, school.duties, school.dress] as Record<string, unknown>[]) {
    for (const key of ['attendanceExempt', 'leightonApprovalDay', 'baileySigned', 'studentSupport', 'staffSupport', 'lastDay', 'trialUntil', 'cooldownUntil']) {
      if (!(key in fields)) continue;
      fields[key.replace(/[A-Z]/g, letter => '_' + letter.toLowerCase())] ??= fields[key];
      delete fields[key];
    }
  }

  // 单次票和负重训练原本已按日历日计数。只换算旧版按开局天数记下的日期。
  renameWardrobe('deadwood_gym');
  const key = renameNPC('deadwood_gym_coach');
  const start = Math.floor(V.startDate / TimeConstants.secondsPerDay);
  if (body_growth.settled_day >= 0) body_growth.settled_day += start;
  if (gym.doren_checked_day >= 0) gym.doren_checked_day += start;
  if (gym.doren_interaction_day >= 0) gym.doren_interaction_day += start;
  if ('washed_today' in gym) delete gym.washed_today;
  const coach = V.per_npc[key];
  if (!coach) return;
  if (coach.gym_guided_day === coach.gym_advice_day) delete coach.gym_plan;
  delete coach.gym_guided_day;
  if (coach.gym_advice_day >= 0) coach.gym_advice_day += start;
  if (coach.gym_last_day >= 0) coach.gym_last_day += start;
}
