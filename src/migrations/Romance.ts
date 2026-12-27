import type { SydneyState } from '@/module/Romance/Sydney';

export default function convertRomance({ robin, sydney: state }: typeof V.Romance): void {
  // 雇员、课次和游戏次数已有完整记录，旧计数和选项不再参与结算。
  if ('shop_staff' in robin) {
    for (const key of ['shop_staff', 'tutor_subject', 'stall_taste_day', 'flower_selection']) Reflect.deleteProperty(robin, key);
    if ('stage' in robin.doctor) delete robin.doctor.stage;
  }

  const old = state as SydneyState & Record<string, unknown>;
  if (!('dorm_invited' in old)) return;
  const estate: Record<string, unknown> = state.estate;
  state.dorm = old.dorm_visited ? 'visited' : old.dorm_invited ? 'invited' : '';
  state.estate.access = estate.visited ? 'visited' : estate.invited ? 'invited' : '';

  // 旧档按站保留年份。只续接最近一次万圣夜已经走到的地方。
  const stops = ['robin', 'whitney', 'kylar', 'sydney', 'rest', 'morning'] as const;
  const years = ['robin_halloween_year', 'whitney_halloween_year', 'kylar_halloween_year', 'halloween_year', 'halloween_rest_year', 'sirris_halloween_visit_year'];
  for (const [i, key] of years.entries()) {
    const year = Number(old[key]);
    if (year && year >= state.halloween.year) state.halloween = { year, stage: stops[i] };
    delete old[key];
  }

  const day = Time.days;
  state.daily = { day };
  const today = state.daily;
  for (const key of ['science_notes', 'read', 'talk', 'tease', 'wardrobe', 'garden', 'quarters', 'temple_bath', 'trial_talk', 'night_wake']) {
    if (old[key + '_day'] === day) today[key] = true;
    delete old[key + '_day'];
  }
  for (const key of ['study', 'garden', 'kitchen', 'room', 'tease', 'recipe', 'sirris_talk', 'dinner', 'garden_rain', 'upstairs_tension']) {
    if (estate[key + '_day'] === day) today['estate_' + key] = true;
    delete estate[key + '_day'];
  }
  if (estate.visit_met_day === day) today.met = true;
  if (estate.bath_visit_day === day) today.bath = String(estate.bath_visitor || 'done');
  if (old.touch_day === day) today.touch = String(old.touch_part);
  for (const key of ['dorm_invited', 'dorm_visited', 'touch_day', 'touch_part', 'bath_return']) delete old[key];
  for (const key of ['invited', 'visited', 'visit_met_day', 'bath_visit_day', 'bath_visitor', 'study_insight']) delete estate[key];
}
