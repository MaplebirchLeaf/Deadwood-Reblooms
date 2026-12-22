import definitions from '@/assets/Breakthroughs/achievements.json';
import type Breakthroughs from '../Breakthroughs';

export default function Achievements(breakthroughs: Breakthroughs): void {
  const { core, attributes, progress } = breakthroughs;
  for (const { id, ...config } of definitions) core.tool.patch.feats.add(id, config);

  // append 晚于本回合快照。只有原版实际授予成就后才同步日期。
  const earn = (feat: string) => {
    core.SugarCube.Wikifier.wikifyEval(`<<earnFeat "${feat}">>`);
    const date = V.feats.currentSave[feat];
    const saved = core.SugarCube.State.current?.variables.feats as typeof V.feats | undefined;
    if (date && saved?.currentSave) saved.currentSave[feat] = date;
  };

  core.dynamic.State.add('append', 'deadwood-reblooms-breakthrough-feats', {
    cond: () => breakthroughs.canProgress && !!V.feats?.currentSave,
    action: () => {
      for (const id of attributes) {
        const { reward } = progress[id];
        if (!V.feats.currentSave[reward] && breakthroughs.atLimit(id)) earn(reward);
      }
      if (V.Breakthroughs.trinity.unlocked && V.angel >= 6 && V.fallenangel >= 4 && V.demon >= 6 && !V.feats.currentSave['Deadwood Reblooms Three in One']) earn('Deadwood Reblooms Three in One');
      if (V.Breakthroughs.traits.incorrigible && !V.feats.currentSave['Deadwood Reblooms Every Limit Broken']) earn('Deadwood Reblooms Every Limit Broken');
    }
  });
}
