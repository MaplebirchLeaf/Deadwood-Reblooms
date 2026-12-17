import type { Module } from '@scml-dol-maplebirch/types';

export default class UnLockCheatAndCombatStatusDisplay implements Module {
  public constructor(private readonly core: typeof maplebirch) {}

  public preInit(): void {
    this.core.tool.inject({
      locationPassage: {
        StoryCaption: [{ src: ' and $cheatsEnabled is true', to: '', expected: 1 }]
      }
    });

    this.core.tool.wrap('stateman', function (next) {
      if (V.position === 'stalk') return next();
      const index = this.output.childElementCount;
      next();
      const stats = this.output.children[index]?.querySelectorAll(':scope > span');
      if (stats?.length !== 4) return;
      const [health, arousal, anger, trust] = stats;
      health.append(` (${Math.round(V.enemyhealth)}/${V.enemyhealthmax})`);
      arousal.append(` (${Math.round(V.enemyarousal)}/${V.enemyarousalmax})`);
      anger.append(` (${Math.round(V.enemyanger)}/${V.enemyangermax})`);
      trust.append(` (${Math.round(V.enemytrust)})`);
    });
  }
}
