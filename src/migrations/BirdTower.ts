import type { HawkChild } from '@/module/BirdTower/Growth';

export default function convertBirdTower(): void {
  for (const child of (V.childRecords ?? []) as HawkChild[]) {
    if (child.species !== 'hawk' || child.deadwood_reblooms) continue;
    const dev = child.development;
    if (dev?.fed_daily == null && dev?.fed_total == null) continue;

    // 2.5.8 的三个提示可以同时挂起，按成长顺序逐一保留。
    const growth: HawkChild['deadwood_reblooms'] = {};
    for (const key of ['stage', 'trait', 'timer', 'fed_daily', 'fed_total', 'size_hint', 'hunt_loot']) {
      if (key in dev) Object.assign(growth, { [key]: dev[key] });
      delete dev[key];
    }
    for (const [key, event] of [
      ['grow_hint_fledgling', 'moult'],
      ['grow_hint_subadult', 'flight'],
      ['grow_hint_immature', 'hunt']
    ] as const) {
      if (dev[key]) (growth.pending ??= []).push(event);
      delete dev[key];
    }
    child.deadwood_reblooms = growth;
  }
}
