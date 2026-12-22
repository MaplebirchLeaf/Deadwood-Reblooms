// 原版 getRobinLocation 决定当前位置。这里只排除活动结束前会撞上的日程。
export function robinFree(minutes: number, place: 'school' | 'home' | 'away'): boolean {
  const { Robin } = C.npc;
  if (Robin.init !== 1 || Robin.state !== 'active' || V.robin.punishment.current !== 'none' || V.robin.hurt.daysLeft || Robin.trauma >= 80) return false;
  const location = window.getRobinLocation();
  const start = Time.hour * 60 + Time.minute;
  const end = start + minutes;
  if (place === 'school')
    return (
      location === 'school' &&
      [
        [480, 540],
        [720, 780],
        [900, 960]
      ].some(([from, to]) => start >= from && end <= to)
    );
  if (location !== 'orphanage' && !(place === 'away' && location === 'deadwood_reblooms_home')) return false;
  if (start < 420 || end > 1260 || (Time.schoolDay && start < 960 && end > 480)) return false;
  if (Time.isWeekEnd() && start < 1020 && end > 540 && Weather.precipitation !== 'rain') return false;
  if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && end > 1020) return false;
  if (V.halloween === 1 && Time.monthDay === 31 && start < 1140 && end > 960) return false;
  if (start < 1050 && end > 990) {
    const waters =
      V.robin.orphanage.watersGarden && Robin.trauma < 50 && Weather.precipitation !== 'rain' && (Weather.precipitation !== 'snow' || V.alex_greenhouse >= 3) && window.orphanagePlotsPlanted();
    if (waters && start < 1020 && !window.orphanagePlotsWatered()) return false;
    const bath = waters ? 1020 : 990;
    if (!V.daily.robin.metPcInBath && start < bath + 30 && end > bath) return false;
  }
  const estate = maplebirch.get('Finance')?.realEstate;
  return !estate || ((estate.outings.plan?.name !== 'Robin' || !estate.outings.travelling) && estate.life.free('Robin', minutes));
}
