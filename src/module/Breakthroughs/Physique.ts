export default class Physique {
  public canBreak(part: 'arms' | 'legs' | 'head'): boolean {
    if (V.combat !== 1 || !V.Breakthroughs.traits.physique || V.Breakthroughs.physique.break_used) return false;
    switch (part) {
      case 'arms':
        return pcAreArmsBound();
      case 'legs':
        return V.feetuse === 'bound' || V.leftleg === 'bound' || V.rightleg === 'bound';
      case 'head':
        return V.head === 'bound';
    }
  }
}
