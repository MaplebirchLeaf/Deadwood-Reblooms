import definitions from '@/assets/MoreTransformations/achievements.json';

export default function Achievements(core: typeof maplebirch): void {
  for (const { id, ...config } of definitions) core.tool.patch.feats.add(id, config);
  const mod = core.get('DeadwoodReblooms')!;
  const forms = core.get('MoreTransformations')!;
  core.dynamic.State.add('append', 'deadwood-reblooms-transformation-feats', {
    cond: () => !V.statFreeze && !V.frozenValues && !V.replayScene && !!V.feats?.currentSave && !mod.debug.testing('MoreTransformations'),
    action: () => {
      const { horse, whale, raven } = V.maplebirch.transformation;
      if (horse.level >= 6) mod.earn('Deadwood Reblooms Horse Transformation');
      if (whale.level >= 6) mod.earn('Deadwood Reblooms Whale Transformation');
      if (raven.level >= 6) mod.earn('Deadwood Reblooms Raven Transformation');
      const { bound, returns } = V.MoreTransformations.treasure;
      if ((bound && forms.undead.active) || returns > 0) mod.earn('Deadwood Reblooms Cursed Flesh');
      if (returns > 0) mod.earn('Deadwood Reblooms Back Among the Living');
    }
  });
}
