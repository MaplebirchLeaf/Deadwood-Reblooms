/** 存档命名调整只在初始化和读档时转换，保留现有进度及冻结快照。 */
const field_names = {
  CelestialAnomalies: ['solarEclipse', 'meteorShower'],
  DeadwoodReblooms: ['baileyRentDebt', 'wardrobeSearch', 'activeTab'],
  LifeSimulation: ['historyProject'],
  'LifeSimulation.history_project': ['availableDay', 'kylarStreet', 'kylarPrepared'],
  'LifeSimulation.school': ['attendanceExempt', 'attendanceDay', 'leightonApprovalDay', 'baileySigned', 'studentSupport', 'staffSupport', 'clothesStored'],
  'LifeSimulation.school.duties': ['lastDay'],
  'LifeSimulation.school.dress': ['trialUntil', 'cooldownUntil'],
  'MoreTransformations.harbour.raid': ['needsEffects'],
  'MoreTransformations.treasure': ['zephyrCoins', 'crewCoins', 'museumCoins'],
  'Orchard.remy.pregnancy': ['testId'],
  'Psyche.episode': ['needsEffects'],
  'StreetLife.bounties': ['completedTypes', 'hunterDay'],
  'StreetLife.heist': ['preparationChoices', 'mickeyReview', 'vaultFailed', 'escapeFailure', 'policePlan', 'raisedAlarm', 'escapeMode', 'bankClosedUntil', 'bankReaction', 'lateReport'],
  'StreetLife.smuggler_pub': ['workDay', 'listenDay', 'restAt', 'teaDay', 'teaCount'],
  SydneyExpansion: [
    'robinHalloweenYear',
    'whitneyHalloweenYear',
    'halloweenYear',
    'christmasYear',
    'halloweenRestYear',
    'christmasRestYear',
    'sirrisHalloweenVisitYear',
    'scienceHint',
    'dormInvited',
    'dormVisited',
    'dormScene',
    'halloweenTalkYear',
    'christmasTalkYear',
    'readDay',
    'talkDay',
    'teaseDay',
    'wardrobeDay',
    'gardenDay',
    'quartersDay',
    'templeBathDay',
    'bathReturn',
    'trialTalkDay',
    'touchDay',
    'touchPart'
  ],
  'SydneyExpansion.estate': ['visitDay', 'familyTalk', 'kylarTalk', 'studyDay', 'studyInsight', 'gardenDay', 'kitchenDay', 'roomDay', 'teaseDay', 'bathVisitDay', 'bathVisitor'],
  'VanillaPlus.attitudes': ['ironWill'],
  VanillaPlus: ['orphanEvents', 'divineTransformations', 'handGrip', 'npcDoublePenetration'],
  'VanillaPlus.orphan_events': ['mirrorDay', 'mirrorDone', 'mirrorStage'],
  'VanillaPlus.divine_transformations': ['beautyBonus', 'expungeUsed', 'contactHeld'],
  'VanillaPlus.npc_double_penetration': ['playerLegLock', 'partnerLocation', 'partnerVagina'],
  'VanillaPlus.physique': ['breakUsed'],
  'VanillaPlus.exhibitionism': ['levelFive'],
  'VanillaPlus.deviancy': ['levelFive'],
  'VanillaPlus.promiscuity': ['levelFive'],
  'VanillaPlus.willpower': ['painShield']
} as const;

function as_record(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
}

function move(record: Record<string, unknown>, old_name: string, new_name: string): void {
  if (!Object.hasOwn(record, old_name)) return;
  if (!Object.hasOwn(record, new_name)) record[new_name] = record[old_name];
  delete record[old_name];
}

function rename(variables: Record<string, unknown>): void {
  for (const [path, names] of Object.entries(field_names)) {
    let target: Record<string, unknown> | undefined = variables;
    for (const part of path.split('.')) target = as_record(target?.[part]);
    if (!target) continue;
    for (const old_name of names)
      move(
        target,
        old_name,
        old_name.replace(/[A-Z]/g, letter => '_' + letter.toLowerCase())
      );
  }

  const life = as_record(variables.LifeSimulation);
  const medicine = as_record(life?.medicine);
  for (const value of Object.values(as_record(medicine?.uses) ?? {})) {
    const use = as_record(value);
    if (use) move(use, 'settledDay', 'settled_day');
  }

  const street = as_record(variables.StreetLife);
  const heist = as_record(street?.heist);
  const per_npc = as_record(variables.per_npc);
  if (per_npc && Array.isArray(heist?.crew)) {
    for (const key of heist.crew) {
      if (typeof key !== 'string') continue;
      const employment = as_record(as_record(per_npc[key])?.heist);
      if (employment) move(employment, 'businessDay', 'business_day');
    }
  }

  if (Array.isArray(variables.NPCList)) {
    for (const value of variables.NPCList) {
      const npc = as_record(value);
      const state = as_record(npc?.VanillaPlus);
      if (state) move(state, 'npcDoublePenetration', 'npc_double_penetration');
    }
  }
}

export function migrate_story_variables(variables: Record<string, unknown>): void {
  rename(variables);
  const frozen = as_record(variables.frozenValues);
  if (frozen) rename(frozen);
}

export function migrate_story_history(history: ReadonlyArray<{ variables: Record<string, unknown> }>): void {
  for (const moment of history) migrate_story_variables(moment.variables);
}
