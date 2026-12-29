import { renameNPC, renameWardrobe } from '@/migrations/Names';

// 2.5.8 的四个恋人模块各自保存进度。只带入现有日常仍使用的字段。
function restore(target: object, source: object): void {
  for (const key of Object.keys(target)) {
    if (Object.hasOwn(source, key)) Reflect.set(target, key, Reflect.get(source, key));
  }
}

export default function convertRomance(romance: typeof V.Romance): void {
  const { robin, kylar, whitney, sydney } = romance;
  if (V.KylarExpansion) {
    restore(kylar, V.KylarExpansion);
    renameWardrobe('kylar_manor', 'deadwood_reblooms_kylar');
    const memory = maplebirch.npc.memory('Kylar');
    if (V.KylarExpansion.stay_invited) memory.add('deadwood-reblooms:stay');
    if (V.KylarExpansion.notes_repaired) memory.add('deadwood-reblooms:notes');
    delete V.KylarExpansion;
  }
  if (V.WhitneyExpansion) {
    restore(whitney, V.WhitneyExpansion);
    whitney.arc_day = V.WhitneyExpansion.aftercare_day;
    if (V.WhitneyExpansion.rescued) maplebirch.npc.memory('Whitney').add('deadwood-reblooms:rescued');
    delete V.WhitneyExpansion;
  }
  if (V.RobinExpansion) {
    const { doctor, asylum, investment, pc_loan, ...shop } = V.RobinExpansion;
    restore(robin, shop);
    restore(robin.doctor, doctor);
    restore(robin.asylum, asylum);
    restore(robin.investment, investment);
    robin.loan = pc_loan;

    // 旧店员名册按职位排序。未雇用的应聘者、常客和家教家庭也由原版 per_npc 保管。
    const roster = Array.from({ length: Math.min(2, shop.shop_staff) }, (_, i) => robin.shop_roster[i] ?? 'deadwood_robin_shop_staff_' + i);
    for (const id of ['shop_regular', 'tutor_pupil', 'tutor_parent', 'shop_staff_0', 'shop_staff_1', 'shop_orphan_0', 'shop_orphan_1']) {
      const old = 'deadwood_robin_' + id;
      if (!V.per_npc[old]) continue;
      const npc = V.per_npc[old];
      if (npc.shop_orphan && npc.shop_paid_weeks > 0) npc.shop_wage_seen ??= false;
      delete npc.shop_paid_week;
      delete npc.shop_paid_weeks;
      const key = renameNPC(old);
      const i = roster.indexOf(old);
      if (i !== -1) roster[i] = key;
    }
    robin.shop_roster = roster.filter(key => V.per_npc[key]);

    if (asylum.severe_days > 0) robin.asylum.severe_since = asylum.warning_day;
    if (shop.topics.tutor) maplebirch.npc.memory('Robin').add('deadwood-reblooms:tutor');
    delete V.RobinExpansion;
  }

  const orchard = V.Orchard ?? V.Countryside?.orchard;
  if (orchard?.remy) {
    const { romance: dating, ended } = orchard.remy;
    if (ended || dating) maplebirch.npc.memory('Remy').add(ended ? 'deadwood-reblooms:ended' : 'deadwood-reblooms:dating');
    delete orchard.remy;
  }

  const old = V.SydneyExpansion;
  if (!old) return;
  if (old.scienceHint) V.sydneySeen.pushUnique('deadwood-reblooms:science');
  const { estate } = old;
  sydney.dorm = old.dormVisited ? 'visited' : old.dormInvited ? 'invited' : '';
  sydney.dorm_scene = old.dormScene;
  sydney.estate.access = estate.visited ? 'visited' : estate.invited ? 'invited' : '';
  sydney.estate.visit_day = estate.visitDay;
  sydney.estate.family_talk = estate.familyTalk;
  sydney.estate.kylar_talk = estate.kylarTalk;
  sydney.halloween_talk_year = old.halloweenTalkYear;
  sydney.christmas_year = old.christmasYear;
  sydney.christmas_rest_year = old.christmasRestYear;
  sydney.christmas_talk_year = old.christmasTalkYear;

  // 同一年的万圣夜只续接最后一站。
  const stops = { robin: old.robinHalloweenYear, whitney: old.whitneyHalloweenYear, sydney: old.halloweenYear, rest: old.halloweenRestYear, morning: old.sirrisHalloweenVisitYear };
  for (const stage of Object.keys(stops) as (keyof typeof stops)[]) {
    const year = stops[stage];
    if (year && year >= sydney.halloween.year) sydney.halloween = { year, stage };
  }

  const day = Time.days;
  const today = sydney.daily;
  today.day = day;
  const school = { science_notes: old.science_notes_day, temple_bath: old.templeBathDay, trial_talk: old.trialTalkDay, night_wake: old.night_wake_day };
  for (const [key, date] of Object.entries(school)) if (date === day) today[key] = true;
  for (const key of ['read', 'talk', 'tease', 'wardrobe', 'garden', 'quarters']) if (old[key + 'Day'] === day) today[key] = true;
  for (const key of ['study', 'garden', 'kitchen', 'room', 'tease']) if (estate[key + 'Day'] === day) today['estate_' + key] = true;
  if (estate.recipe_day === day) today.estate_recipe = true;
  if (estate.bathVisitDay === day) today.bath = estate.bathVisitor || 'done';
  if (old.touchDay === day) today.touch = old.touchPart;
  delete V.SydneyExpansion;
}
