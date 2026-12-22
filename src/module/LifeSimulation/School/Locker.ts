export default class Locker {
  /** 以原版暂存衣物为准，避免存档中的提示标记失步后无法取衣。 */
  public get occupied(): boolean {
    return setup.clothingLayer.all.some((slot: string) => V.store[slot]?.some((item: { location?: string }) => item.location === 'lifeSimulationSchool'));
  }

  /** 上课日存放满一小时后，每天只检定一次，百分之一概率丢失一件完整衣物。 */
  public check(): void {
    if (!Time.schoolDay || Time.hour < 9 || Time.hour >= 17 || V.replayScene || V.statFreeze || !this.occupied) return;
    const school = V.LifeSimulation.school;
    if (!school.locker_stored_at) {
      school.locker_stored_at = Time.date.timeStamp;
      return;
    }
    if (school.locker_checked_day === Time.days || school.locker_missing || Time.date.timeStamp - school.locker_stored_at < 3600) return;
    school.locker_checked_day = Time.days;
    if (maplebirch.get('DeadwoodReblooms')!.random.int(1, 100) !== 1) return;
    type StoredItem = { name: string; cn_name?: string; cn_name_cap?: string; location: string; temp?: number; outfitPrimary?: Record<string, string>; outfitSecondary?: [string, string] };
    const candidates = (setup.clothingLayer.all as string[]).flatMap(slot =>
      ((V.store[slot] as StoredItem[] | undefined) ?? [])
        .filter(item => item.location === 'lifeSimulationSchool' && item.name !== 'naked' && !item.temp && !item.outfitSecondary)
        .map(item => ({ slot, item }))
    );
    if (!candidates.length) return;
    const { slot, item } = candidates[maplebirch.get('DeadwoodReblooms')!.random.int(0, candidates.length - 1)];
    for (const [part, name] of Object.entries({ ...item.outfitPrimary, [slot]: item.name })) {
      const stored = V.store[part] as StoredItem[];
      const index = stored.findIndex(piece => piece.location === 'lifeSimulationSchool' && piece.name === name && (part === slot || piece.outfitSecondary?.[0] === slot));
      if (index >= 0) stored.splice(index, 1);
    }
    school.locker_missing = { name: item.name, cn_name: item.cn_name_cap ?? item.cn_name ?? item.name };
  }
}
