import type { HawkChild } from '@/module/BirdTower/Growth';

type LegacyHawk = HawkChild & { deadwood_reblooms?: HawkChild['hawk_growth'] };

export function beforeFill(vars: typeof V = V): void {
  for (const child of (vars.childRecords ?? []) as LegacyHawk[]) {
    if (child.species !== 'hawk') continue;
    if (child.deadwood_reblooms) {
      child.hawk_growth = { ...child.deadwood_reblooms, ...child.hawk_growth };
      delete child.deadwood_reblooms;
    }
    const dev = child.development;
    if (dev?.fed_daily == null && dev?.fed_total == null) continue;

    // 2.5.8 的三个提示可以同时挂起，按成长顺序逐一保留。
    const growth = (child.hawk_growth ??= {});
    for (const key of ['stage', 'trait', 'timer', 'fed_daily', 'fed_total', 'size_hint', 'hunt_loot']) {
      if (key in dev && !(key in growth)) Object.assign(growth, { [key]: dev[key] });
      delete dev[key];
    }
    for (const [key, event] of [
      ['grow_hint_fledgling', 'moult'],
      ['grow_hint_subadult', 'flight'],
      ['grow_hint_immature', 'hunt']
    ] as const) {
      if (dev[key] && !growth.pending?.includes(event)) (growth.pending ??= []).push(event);
      delete dev[key];
    }
  }
}
