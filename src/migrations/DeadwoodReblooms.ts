// 0.5.14.7 新档的罪行已分类，缺标时 backComp 会按旧数值重建，清空尚未处理的案底。
export function beforeBackComp(): void {
  if ((V.StreetLife || V.Transport) && V.objectVersion && V.crime?.events) V.objectVersion.crime ??= 1;
}

// 2.5.8 把进行中的遭遇次数写进了偏好设置。
export function afterFill(): void {
  if (!maplebirch.get('LongerCombat')) return;
  const settings = V.options.maplebirch.LongerCombat;
  if (!settings || !('rounds' in settings)) return;
  if (V.combat === 1 && settings.rounds > 0) V.DeadwoodReblooms.encounter_rounds = settings.rounds;
  delete settings.rounds;
  delete settings.end;
}
