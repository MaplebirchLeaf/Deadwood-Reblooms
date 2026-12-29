import type Breakthroughs from '../Breakthroughs';

export default function Achievements(breakthroughs: Breakthroughs): void {
  const { core, attributes, progress } = breakthroughs;

  const mod = core.get('DeadwoodReblooms')!;
  core.dynamic.State.add('append', 'deadwood-reblooms-breakthrough-feats', {
    cond: () => breakthroughs.canProgress && !!V.feats?.currentSave,
    action: () => {
      for (const id of attributes) {
        const { reward } = progress[id];
        if (breakthroughs.atLimit(id)) mod.earn(reward);
      }
      if (V.Breakthroughs.trinity.unlocked && V.angel >= 6 && V.fallenangel >= 4 && V.demon >= 6) mod.earn('Deadwood Reblooms Three in One');
      if (V.Breakthroughs.traits.incorrigible) mod.earn('Deadwood Reblooms Every Limit Broken');
    }
  });
}
