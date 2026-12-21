export default function Physique(core: typeof maplebirch) {
  const { physique } = core.get('Breakthroughs')!;
  core.dynamic.State.add('gate', 'physique-break-bindings', {
    output: 'deadwood-reblooms-physique-break-bindings',
    cond: () => V.combat !== 1 && !!V.Breakthroughs?.traits.physique && window.breakableSoftBinding()
  });
  for (const [key, actionType] of [
    ['arms', 'leftaction'],
    ['legs', 'feetaction'],
    ['head', 'mouthaction']
  ] as const) {
    const part = key.toUpperFirst();
    core.combat.actions.reg({
      id: `physique-break-${key}`,
      actionType,
      cond: () => physique.canBreak(key),
      display: () => core.t(`deadwood-reblooms:Breakthroughs:physique:action:break${part}`),
      value: () => `BreakthroughsPhysiqueBreak${part}`,
      color: 'def',
      effect: `<<deadwood-reblooms-physique-combat-break "${key}">>`
    });
  }
}
