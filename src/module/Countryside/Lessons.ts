import type Countryside from '../Countryside';

export const subjects = ['mushrooms', 'bees', 'berries', 'wine'] as const;
export type Subject = (typeof subjects)[number];

export default class Lessons {
  constructor(private readonly countryside: Countryside) {}

  public get offered(): Subject[] {
    const { orchard, inventory, apiary, core } = this.countryside;
    const { knowledge, mushrooms, berries } = V.Countryside;
    if (knowledge.length === subjects.length || V.nextPassage || V.nextPassageCheck || V.eventforced || V.possessed || V.replayScene || V.frozenValues || V.statFreeze || V.combat) return [];
    const library = V.passage === 'School Library';
    if (library) {
      if (!core.get('DeadwoodReblooms')!.link('Library Study')) return [];
    } else if (!this.countryside.alexHere || !orchard.canWork || orchard.farmInterrupted) return [];

    const woodland = V.alexFarm.upgrades.woodland >= 1;
    const fruit = orchard.available('farm');
    return subjects.filter(topic => {
      if (knowledge.includes(topic)) return false;
      switch (topic) {
        case 'mushrooms':
          return (library || woodland) && (mushrooms.found || inventory.available('mushroom') > 0);
        case 'bees':
          return library ? apiary.hasComb : apiary.canAsk;
        case 'berries':
          return (library || woodland || fruit) && berries.known.length > 0;
        case 'wine':
          return fruit;
      }
    });
  }

  public learn(topic: Subject): boolean {
    if (!this.offered.includes(topic)) return false;
    if (topic === 'bees' && V.passage !== 'School Library' && !this.countryside.apiary.ask()) return false;
    V.Countryside.knowledge.push(topic);
    const { core } = this.countryside;
    // 等学习结果页挂载，避免切页清掉原版成就提示。
    core.once(':passageend', () => core.get('DeadwoodReblooms')!.earn(`Deadwood Reblooms Knowledge ${topic}`));
    return true;
  }
}
