export default class Combat {
  public static register(core: typeof maplebirch): void {
    if (core.get('LongerCombat')) {
      // DoLX 用独立的进度条决定回合结束。沿用本轮已经抽出的比例，重绘时不再结算。
      core.tool.wrap('deadwood-reblooms-longer-combat', next => {
        const rounds = V.DeadwoodReblooms.encounter_rounds ?? 0;
        const result = next();
        if (V.DeadwoodReblooms.encounter_rounds === rounds + 1 && V.enemyarousalmax > 0 && V.enemypleasuremax > 0) {
          V.enemypleasure = Math.floor((V.enemyarousal / V.enemyarousalmax) * V.enemypleasuremax);
          if (V.enemytype === 'beast') V['enemypleasure' + (V.active_enemy + 1)] = V.enemypleasure;
        }
        return result;
      });
    }
    if (core.get('UnLockCheatAndCombatStatusDisplay')) {
      // DoLX 自带五项数值显示，沿用它的排版，避免改写玩家的显示设置。
      core.tool.inject({
        widgetPassage: {
          'Widgets State Man': [{ srcmatchgroup: /<<if \$enemystatstyle is "full">>(\[_enemy\w+(?:\/[$_]enemy\w+)?\])<<\/if>>/g, to: '$1', expected: 38 }]
        }
      });
    }
  }
}
