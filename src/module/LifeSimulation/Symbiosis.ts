import Debug from '../DeadwoodReblooms/Debug';

export default class Symbiosis {
  public get count(): number {
    if (Debug.testing('Symbiosis')) return 6;
    if (!V.settings?.tentaclesEnabled || !V.settings.parasitePregnancyEnabled || !V.feats?.currentSave?.['Broodmother Host']) return 0;
    const pregnancies = [V.sexStats?.anus?.pregnancy, V.player.vaginaExist ? V.sexStats?.vagina?.pregnancy : null];
    return pregnancies.reduce((total, pregnancy) => {
      if (pregnancy?.type !== 'parasite') return total;
      return total + pregnancy.fetus.filter((parasite: { creature?: string }) => parasite.creature?.includes('Tentacle')).length;
    }, 0);
  }

  public strike(): number {
    if (!V.LifeSimulation || V.combat !== 1 || V.consensual || V.possessed || V.statFreeze || V.frozenValues || V.alternateCharacter || V.replayScene) return 0;
    if (!['man', 'beast', 'plant'].includes(V.enemytype) || V.enemyhealth <= 0) return 0;
    const count = this.count;
    if (count === 0) return 0;
    return count * 0.05;
  }

  public preInit(core: typeof maplebirch): void {
    // 每次主动命中都加伤，协助提示每回合只显示一次。
    core.tool.macro.before(
      'effectsman',
      () => {
        delete T.deadwood_reblooms_symbiosis;
      },
      ':storyinit'
    );
    // 在原版分配给各 NPC 之前加伤害，战败与目标选择由原版处理。
    core.tool.inject({
      widgetPassage: {
        Widgets: [
          {
            src: '<<set _thedamage to (2 * _defiance * ($physique / 4000))>>',
            applyafter:
              '\n\t\t<<if _thedamage gt 0 and _args[2] isnot "passive">><<set _deadwood_reblooms_symbiosis_bonus to maplebirch.get("LifeSimulation")?.symbiosis.strike() ?? 0>><<set _thedamage *= 1 + _deadwood_reblooms_symbiosis_bonus>><<if _deadwood_reblooms_symbiosis_bonus gt 0 and !_deadwood_reblooms_symbiosis>><<set _deadwood_reblooms_symbiosis to true>><span class="def"><<lanSwitch "You feel something move as you strike. It lashes out with you." "你出手时，触手跟着抽了过去。">></span><br><</if>><</if>>',
            expected: 1
          }
        ]
      }
    });
  }
}
