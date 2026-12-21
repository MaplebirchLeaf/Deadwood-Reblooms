export default function Physique(core: typeof maplebirch) {
  const { physique } = core.get('Breakthroughs')!;
  for (const [part, actionType, bound] of [
    ['Arms', 'leftaction', () => pcAreArmsBound()],
    ['Legs', 'feetaction', () => V.feetuse === 'bound' || V.leftleg === 'bound' || V.rightleg === 'bound'],
    ['Head', 'mouthaction', () => V.head === 'bound']
  ] as const) {
    const key = part.toLowerCase();
    core.combat.actions.reg({
      id: `physique-break-${key}`,
      actionType,
      cond: () => V.combat === 1 && physique.canBreakBindings && bound(),
      display: () => core.t(`deadwood-reblooms:Breakthroughs:physique:action:break${part}`),
      value: () => `BreakthroughsPhysiqueBreak${part}`,
      color: 'def',
      effect: `<<deadwood-reblooms-physique-combat-break "${key}">>`
    });
  }
}
