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
    const memory = maplebirch.npc.memory('Kylar');
    if (V.KylarExpansion.stay_invited) memory.add('deadwood-reblooms:stay');
    if (V.KylarExpansion.notes_repaired) memory.add('deadwood-reblooms:notes');
    delete V.KylarExpansion;
  }
  if (V.WhitneyExpansion) {
    restore(whitney, V.WhitneyExpansion);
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
