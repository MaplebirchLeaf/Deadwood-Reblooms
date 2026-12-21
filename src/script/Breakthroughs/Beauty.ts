export default function (maplebirch: typeof window.maplebirch) {
  const { beauty } = maplebirch.get('Breakthroughs')!;
  const action = 'BreakthroughsCharm';
  const { macro } = maplebirch.tool;
  maplebirch.combat.actions.reg({
    id: 'beauty-charm',
    actionType: 'mouthaction',
    cond: () => T.mouthOptions === 'free' && beauty.canCharm,
    display: () => lanSwitch('Charm', '诱惑'),
    value: () => action,
    color: 'lewd',
    difficulty: () => (V.settings.blindStatsEnabled || V.settings.skillCheckStyle === 'skillname' ? '' : `(<<skillDifficultyText ${beauty.chance}>>)`),
    effect: '<<deadwood-reblooms-beauty-charm>>'
  });

  // 其他动作先击倒目标时，原版会自动换人，取消本次诱惑。
  macro.before(
    'setnewtarget',
    () => {
      if (V.mouthaction === action && V.mouthtarget === V.oldtarget) V.mouthaction = 'rest';
    },
    ':storyinit'
  );

  // 改打同伴的敌人跳过本次原版行动。多人的伤害由框架在回合末统一结算。
  macro.wrap(
    'man-combat',
    function (next) {
      const npc = V.per_npc[beauty.companion];
      if (!npc || V.enemyhealth <= 0 || V.possessed || V.nextPassage || V.nextPassageCheck || maplebirch.combat.climax) return next();
      const ally = maplebirch.combat.companions.get(npc);
      const index = Number(this.args[0]);
      const attacker = beauty.opponent(index);
      if (!ally?.active || !attacker || T.deadwood_reblooms_charm_hit?.[0] >= ally.health) return next();
      const roll = maplebirch.get('DeadwoodReblooms')!.random.percent();
      if (roll > 25) return next();
      const hit = (T.deadwood_reblooms_charm_hit ??= [0, 0]);
      hit[0] += beauty.damage(attacker, V.enemyno === 1 ? V.enemyhealth : attacker.health);
      if (roll <= 5) hit[1] = 1;
      $(this.output).wiki(`<<personSelect ${index}>><<combatPerson>><<lanSwitch ' turns on your ally.' '转而攻击了你的同伴。'>>`);
    },
    ':storyinit'
  );

  for (const name of ['combatinit', 'endevent']) {
    macro.after(
      name,
      () => {
        if (V.per_npc[beauty.companion]) maplebirch.SugarCube.Wikifier.wikifyEval(`<<clearNPC "${beauty.companion}">>`);
      },
      ':storyinit'
    );
  }

  maplebirch.tool.inject({
    widgetPassage: {
      // 倒戈沿用原版的脱离与换目标流程，不结算击倒奖励。
      'Widgets NPC Damage': ['<<llpain>><<pain -15>><<llstress>><<stress -12>><<lltrauma>><<trauma -18>>', '<<violence -10>>'].map(src => ({
        src,
        to: `<<if _args[1] isnot "deadwood-reblooms-charm">>${src}<</if>>`,
        expected: 1
      })),
      'Widgets Difficulty': [
        // 同一诱惑评分公式在明示与隐藏属性分支复用，显示与实际等级一起提高。
        {
          srcmatchgroup: /\$attractiveness \+ \(currentSkillValue\("seductionskill"\) \* 5\)/g,
          applyafter: ' + ($Breakthroughs.traits.beauty ? 2000 : 0)',
          expected: 10
        }
      ]
    }
  });
}
