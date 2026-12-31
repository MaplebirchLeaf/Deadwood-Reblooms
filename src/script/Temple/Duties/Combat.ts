export default function Combat(core: typeof maplebirch): void {
  const { macro } = core.tool;
  const { virgo } = core.get('Temple')!;
  for (const hand of ['right', 'left'] as const) {
    core.combat.actions.reg({
      id: 'virgo-spear-' + hand,
      actionType: `${hand}action`,
      combatType: ['Tentacle', 'Default'],
      cond: () => virgo.hand === hand && !core.get('MoreTransformations')?.vampire.moor.hunting,
      display: () => lanSwitch('Thrust the spear', '挥矛刺击'),
      value: () => 'VirgoSpear' + hand,
      color: 'def',
      order: 1,
      effect: `<<deadwood-reblooms-virgo-strike '${hand}'>>`
    });
  }
  const { exorcism } = core.get('Temple')!.duties;

  macro.wrap('defiance', function (next) {
    // 先看人数。群攻打倒一人后，本次伤害已经由 npcdamage 处理。
    const thrust = this.args[2] === 'virgo';
    if (!this.args[0] || V.enemyno >= 2 || (!exorcism.active && !thrust) || this.args[2] === 'passive' || this.contextHas(ctx => ctx.name === 'tentacleadv')) return next();
    const target = V.NPCList.find(npc => npc.active === 'active' && npc.stance !== 'defeated') ?? V.NPCList[0];
    const result = next();
    const damage = exorcism.damage(target, T.thedamage, thrust);
    V.enemyhealth -= damage - T.thedamage;
    T.thedamage = damage;
    return result;
  });

  macro.wrap('npcdamage', function (next) {
    const thrust = this.contextHas(ctx => ctx.name === 'defiance' && ctx.args[2] === 'virgo');
    if ((!exorcism.active && !thrust) || this.args[1] === 'passive' || this.contextHas(ctx => ctx.name === 'tentacleadv' || (ctx.name === 'defiance' && ctx.args[2] === 'passive'))) return next();
    const index = this.args[0];
    if (index !== undefined) {
      T.thedamage = exorcism.damage(V.NPCList[index], T.thedamage, thrust);
      return next();
    }
    const bonus = exorcism.splash();
    const result = next();
    T.thedamage += bonus;
    return result;
  });

  macro.after(
    'tentacles',
    function () {
      const coil = virgo.coil;
      if (!coil) return;
      T.tentacle = coil;
      $(this.output).wiki("<<tentacleadvdisable _tentacle>><<lanSwitch 'The gold burns through the coil round your wrist.' '缠在腕上的触手被镀金的矛杆烫开了。'>><br>");
    },
    ':storyinit'
  );

  macro.before('tentacle_record', function () {
    const [type, amount, target, source] = this.args;
    if (type !== 'damage' && type !== 'banish') return;
    // 原版的 1 * _multi 会解析成三个独立参数。三位一体传入的是已经算好的数。
    const power = target === '*' ? amount * source : amount;
    if (target === '*') this.args[1] = power;
    if (!this.contextHas(ctx => ctx.name === 'effectstentacleadv') || ['passive', 'settled', 'derived'].includes(source)) return;
    const organ = target === '*' ? T.tentacle : (target ?? T.tentacle);
    const damage = exorcism.damage(organ, power);
    if (damage > power) {
      organ.tentaclehealth -= damage - power;
      this.args[1] = damage;
    }
  });

  macro.before('struggle_part_init', function () {
    if (V.struggle_start || this.args[1] || !exorcism.active || !this.contextHas(ctx => ctx.name === 'struggle_effects')) return;
    for (let i = 0; i < V.struggle.number; i++) {
      const enemy = V.struggle.enemy[i];
      if (enemy.location === this.args[0]) enemy.health -= exorcism.damage(enemy, 1) - 1;
    }
  });

  // 这两处由原版在循环内直接扣血，宏入口还拿不到格挡结果或抗性修正。
  core.tool.inject({
    widgetPassage: {
      'Widgets Effects Hands': [
        {
          src: '<<set $NPCList[_npctodamage].health -= _thedamage>>',
          applybefore: '<<set _thedamage to maplebirch.get("Temple").duties.exorcism.damage($NPCList[_npctodamage], _thedamage)>>',
          expected: 1
        }
      ],
      'Widgets Struggle': [
        {
          srcmatch: /<<set \$struggle\.enemy\[_i\]\.health -= 1>>(?=\s*<<else>>)/,
          to: '<<set $struggle.enemy[_i].health -= maplebirch.get("Temple").duties.exorcism.damage($struggle.enemy[_i], 1)>>',
          expected: 1
        }
      ]
    }
  });
}
