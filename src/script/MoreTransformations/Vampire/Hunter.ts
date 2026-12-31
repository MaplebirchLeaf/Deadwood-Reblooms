export default function Hunter(core: typeof maplebirch): void {
  const { vampire } = core.get('MoreTransformations')!;
  const { moor } = vampire;
  core.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-vampire-blessing'], passage: 'Temple Jordan' });
  core.tool.macro.before('prayoptions', function () {
    if (V.passage !== 'Temple Pray' || Time.dayState === 'night' || V.exposed || V.possessed || V.replayScene || V.statFreeze || V.frozenValues) return;
    const { cellar, holy_water } = V.MoreTransformations.vampire;
    if (cellar && !holy_water && moor.human && !moor.pursued) {
      new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-vampire-water>>');
    }
  });

  function ready() {
    if (V.combat !== 1 || V.enemyhealth <= 0 || V.finish || V.possessed || V.nextPassage || V.nextPassageCheck) return false;
    if (V.orgasmdown > 0 || V.trance > 0 || V.dissociation >= 2 || V.panicparalysis > 0 || V.panicviolence > 0 || (V.pain >= 100 && V.willpowerpain === 0)) return false;
    return moor.hunting && V.NPCList[0].active === 'active';
  }

  function hand() {
    if (!V.MoreTransformations.vampire.holy_water || !ready()) return;
    // 原版先生成左手选项，此时右手的目标尚未初始化。单人战只看哪只手能用。
    if (V.rightarm === 0) return 'rightaction';
    if (V.leftarm === 0) return 'leftaction';
  }

  // 圣矛无需封印裂口就能用来猎杀血族。街头近战武器仍沿用各自的攻击动作。
  for (const hand of ['right', 'left'] as const) {
    if (hand === 'left' && !core.get('Equipment')) continue;
    const slot = hand === 'right' ? 'handheld' : 'handheld_left';
    const spear = () => V.worn[slot].type.includes('virgo_spear');
    const strike = () => (spear() || V.worn[slot].name === 'cane') && V[`${hand}arm`] === 0 && ready() && moor.blessed(hand);
    core.combat.actions.reg({
      id: `vampire-strike-${hand}`,
      actionType: `${hand}action`,
      cond: strike,
      display: () => (spear() ? lanSwitch('Thrust the spear', '挥矛刺击') : lanSwitch('Strike with the cane', '挥动藤杖')),
      difficulty: () => moor.mark(V.worn[slot]),
      value: () => `deadwoodStrike${hand}`,
      color: 'def',
      effect: () => (strike() ? `<<deadwood-reblooms-vampire-thrust ${spear()}>>` : `<<set $${hand}actiondefault to 'rest'>>`)
    });
  }

  core.combat.actions.reg({
    id: 'vampire-holy-water',
    actionType: ['rightaction', 'leftaction'],
    cond: ({ actionType }) => hand() === actionType,
    display: () => lanSwitch('Throw holy water', '泼圣水'),
    value: () => 'deadwoodHolyWater',
    color: 'def',
    order: 1,
    effect: ({ actionType }) => `<<set $${actionType}default to 'rest'>>` + (hand() === actionType ? '<<deadwood-reblooms-vampire-splash>>' : '')
  });
}
