export default class Fluids {
  // prettier-ignore
  private static readonly CONTACT = [
    'mouth', 'mouthentrance', 'mouthimminent', 'othermouth', 'penis', 'penisentrance', 'penisimminent', 'vagina',
    'otheranus', 'otheranusentrance', 'otheranusimminent', 'otheranusfrot', 'leftarm', 'rightarm', 'leftDildoAnus', 'rightDildoAnus', 'feet', 'footjob'
  ];

  // prettier-ignore
  private static readonly ACTIONS = {
    penis: new Set([
      ...Fluids.CONTACT, 'chest', 'thighs', 'cheeks',
      'vaginadouble', 'vaginaentrance', 'vaginaentrancedouble', 'vaginaimminent', 'vaginaimminentdouble',
      'anus', 'anusdouble', 'anusentrance', 'anusentrancedouble', 'anusimminent', 'anusimminentdouble'
    ]),
    vagina: new Set([...Fluids.CONTACT, 'facesit', 'facesitanal', 'frot', 'lefthand', 'righthand', 'leftDildo', 'rightDildo'])
  };

  public constructor(readonly core: typeof maplebirch) {}

  private *participants() {
    for (const [position, index] of (V.npcrow ?? []).entries()) {
      const name = V.npc?.[position];
      const npc = V.NPCList?.[index];
      if (typeof name !== 'string' || !npc || index >= V.enemynomax || npc.active !== 'active' || npc.stance === 'defeated') continue;
      yield { name, npc, index };
    }
  }

  public orgasm(action: () => void): void {
    action();
    if (V.combat !== 1 || T.deniedOrgasm) return;

    const { player, worn } = V;
    if (worn.over_lower.vagina_exposed === 0 || worn.lower.vagina_exposed === 0 || worn.under_lower.vagina_exposed === 0) return;

    const parasite = V.parasite?.penis?.name;
    const semen =
      player.penisExist &&
      !V.femaleclimax &&
      T.semen_released > 0 &&
      condomState('player') !== 'worn' &&
      !playerHasStrapon() &&
      !playerChastity('penis') &&
      (!parasite || parasite === 'parasite') &&
      worn.genitals.name !== 'chastity parasite';
    const goo = player.vaginaExist && V.vaginause === 'othermouth' && T.lube_released > 0 && !playerChastity('vagina');
    if (!semen && !goo) return;

    const { fluids } = this.core.npc;
    for (const { name, npc, index } of this.participants()) {
      if (goo && index === V.vaginatarget) {
        const gush = T.lube_released > 10;
        if (npc.mouth === 'vagina') {
          fluids.add(name, 'mouth', 1, 'goo');
          if (gush) fluids.add(name, 'face', 1, 'goo');
        } else if (npc.mouth === 'vaginaimminent' || (gush && npc.mouth === 'vaginaentrance')) {
          fluids.add(name, 'face', 1, 'goo');
        }
      }

      if (!semen) continue;
      switch (V.penisuse) {
        case 'othervagina':
          if (index !== V.penistarget || npc.chastity?.vagina?.includes('chastity')) break;
          if (npc.vagina === 'penis') fluids.add(name, 'vagina');
          else if (npc.vagina === 'penisentrance' || npc.vagina === 'penisimminent') fluids.add(name, 'vaginaoutside');
          break;
        case 'otheranus':
          if (npc.chastity?.anus?.includes('shield')) break;
          if (npc.penis === 'otheranus' || npc.vagina === 'otheranus') fluids.add(name, 'anus');
          else if ([npc.penis, npc.vagina].some(use => use === 'otheranusentrance' || use === 'otheranusimminent')) fluids.add(name, 'bottom');
          break;
        case 'othermouth':
          if (npc.mouth === 'penis') fluids.add(name, 'mouth');
          else if (npc.mouth === 'penisentrance' || npc.mouth === 'penisimminent') fluids.add(name, 'face');
          break;
        case 'otherpenis':
          if (index >= V.enemyno || npcHasStrapon(index) || npc.chastity?.penis?.includes('chastity')) break;
          if (npc.penis === 'penis') fluids.add(name, 'penis');
          else if (npc.penis === 'penisentrance' || npc.penis === 'penisimminent') {
            fluids.add(name, 'penis');
            fluids.add(name, 'tummy');
          }
          break;
      }
    }
  }

  public ejaculation(action: () => void, output: ParentNode): void {
    action();
    this.tidy(output);
    if (V.combat !== 1) return;

    const { fluids } = this.core.npc;
    for (const { name, npc, index } of this.participants()) {
      const part = npc.penis === 'none' ? 'vagina' : 'penis';
      const use = npc[part];
      const exposedIdle = use === 0 || (use === 'idle' && npc.clothes?.lower?.name === 'naked');
      if (!exposedIdle && !Fluids.ACTIONS[part].has(use)) continue;
      if (part === 'penis') {
        if (npcHasStrapon(index) || condomState(index) === 'worn') continue;
        fluids.add(name, 'penis', 1, 'semen');
      } else {
        fluids.add(name, 'vagina', 1, 'goo');
        if (exposedIdle) fluids.add(name, 'thigh', 1, 'goo');
      }
    }
  }

  private tidy(output: ParentNode): void {
    let hasContent = false;
    let breaks = 0;
    for (const node of Array.from(output.childNodes)) {
      if (node instanceof HTMLBRElement) {
        if (!hasContent || breaks >= 2) node.remove();
        else breaks++;
        continue;
      }
      if (node.nodeType === Node.TEXT_NODE && !node.textContent?.trim()) continue;
      if (node.textContent?.trim() || node instanceof HTMLElement) {
        hasContent = true;
        breaks = 0;
      }
    }
  }
}
