// 2.5.8 把进行中的遭遇次数写进了偏好设置。
export default function convertEncounter(): void {
  const settings = V.options.maplebirch.LongerCombat;
  if (!settings || !('rounds' in settings)) return;
  if (V.combat === 1 && settings.rounds > 0) V.DeadwoodReblooms.encounter_rounds = settings.rounds;
  delete settings.rounds;
  delete settings.end;
}
