import { activeNPC } from './Target';

type Hand = 'left' | 'right';

export default class Grip {
  public canGrip(index: number): boolean {
    if (V.penistarget !== index || !activeNPC(index)) return false;
    return (V.penisuse === 'othervagina' && V.penisstate === 'penetrated') || (V.penisuse === 'otheranus' && V.penisstate === 'otheranus');
  }

  public target(hand: Hand): number | undefined {
    const index = V.Breakthroughs.promiscuity.grip[hand];
    if (index === null) return;
    if (V.combat === 1 && V[`${hand}arm`] === 'handheld' && V[`${hand}target`] === index && this.canGrip(index)) return index;
    this.clear(hand);
  }

  public restore(): void {
    if (V.combat !== 1 || V.orgasmdown < 1) return;
    for (const hand of ['left', 'right'] as const) {
      const index = V.Breakthroughs.promiscuity.grip[hand];
      if (index === null) continue;
      if (V[`${hand}target`] !== index || !this.canGrip(index)) this.clear(hand);
      else if (V[`${hand}arm`] === 0) V[`${hand}arm`] = 'handheld';
    }
  }

  public set(hand: Hand, index: number): boolean {
    if (!this.canGrip(index)) return false;
    V.Breakthroughs.promiscuity.grip[hand] = index;
    V[`${hand}arm`] = 'handheld';
    V[`${hand}target`] = index;
    return true;
  }

  public clear(hand: Hand): void {
    const { grip } = V.Breakthroughs.promiscuity;
    if (grip[hand] === null) return;
    grip[hand] = null;
    if (V[`${hand}arm`] === 'handheld') V[`${hand}arm`] = 0;
  }
}
