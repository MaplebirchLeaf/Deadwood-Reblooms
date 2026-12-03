import templates from '../modules/StateTemplates';

// 3.0.0 曾借用原版 daily 保存这些互动和赌场连胜次数。
const fields: Record<string, Record<string, string>> = {
  casino: {
    deadwoodLoungeGossip: 'lounge_gossip',
    deadwoodLoungeFlirt: 'lounge_flirt',
    deadwoodSicBoTell: 'sic_bo_tell',
    deadwoodSicBoRead: 'sic_bo_read',
    deadwoodSicBoFlirt: 'sic_bo_flirt',
    deadwoodSicBoStreak: 'sic_bo_streak',
    deadwoodSlotStreak: 'slot_streak'
  },
  eden: { 'eden.deadwoodRange': 'range' },
  kylar: { 'kylar.study': 'study' },
  robin: { 'robin.birdReaction': 'bird_reaction' },
  sydney: { 'sydney.tfReactionLibrary': 'reactions.library', 'sydney.tfReactionTemple': 'reactions.temple', 'sydney.tfReactionDorm': 'reactions.dorm' },
  whitney: { 'whitney.ball': 'ball' },
  wren: { deadwoodWrenFlirt: 'flirt' }
};

export default class Daily {
  public static restore(variables: Record<string, any>, paths: ReturnType<typeof maplebirch.tool.migration.create>['utils']): void {
    for (const state of [variables, variables.frozenValues]) {
      const day = state?.DeadwoodReblooms?.daily;
      if (!day) continue;
      for (const [group, defaults] of Object.entries(templates.DeadwoodReblooms.daily)) {
        if (Object.hasOwn(day, group)) continue;
        day[group] = structuredClone(defaults);
        if (group === 'kylar') paths.remove(state, 'daily.kylar.prisonNotes');
        for (const [from, to] of Object.entries(fields[group] ?? {})) {
          paths.move(state, `daily.${from}`, `DeadwoodReblooms.daily.${group}.${to}`);
        }
      }
    }
  }
}
