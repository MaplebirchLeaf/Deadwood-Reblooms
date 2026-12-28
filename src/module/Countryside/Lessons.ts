import type Countryside from '../Countryside';

export const subjects = ['mushrooms', 'bees', 'berries', 'wine'] as const;
export type Subject = (typeof subjects)[number];

export default class Lessons {
  public readonly sessions = 3;

  constructor(private readonly countryside: Countryside) {}

  public get offered(): Subject[] {
    const { orchard, inventory, apiary, core } = this.countryside;
    const { knowledge, study, mushrooms, berries } = V.Countryside;
    if (knowledge.length === subjects.length || V.nextPassage || V.nextPassageCheck || V.eventforced || V.possessed || V.replayScene || V.frozenValues || V.statFreeze || V.combat) return [];
    if (V.passage === 'School Library') return core.get('DeadwoodReblooms')!.link('Library Study') ? subjects.filter(topic => topic in study) : [];
    if (!this.countryside.alexHere || !orchard.canWork || orchard.farmInterrupted) return [];

    const woodland = V.alexFarm.upgrades.woodland >= 1;
    const fruit = orchard.available('farm');
    return subjects.filter(topic => {
      if (topic in study || knowledge.includes(topic)) return false;
      switch (topic) {
        case 'mushrooms':
          return woodland && (mushrooms.found || inventory.available('mushroom') > 0);
        case 'bees':
          return apiary.available;
        case 'berries':
          return (woodland || fruit) && berries.known.length > 0;
        case 'wine':
          return fruit;
      }
    });
  }

  public learn(topic: Subject): boolean {
    if (!this.offered.includes(topic)) return false;
    const { study, knowledge } = V.Countryside;
    if (V.passage !== 'School Library') {
      study[topic] = 0;
      return true;
    }
    if (++study[topic]! < this.sessions) return true;

    delete study[topic];
    knowledge.push(topic);
    const { core } = this.countryside;
    // 等学习结果页挂载，避免切页清掉原版成就提示。
    core.once(':passageend', () => core.get('DeadwoodReblooms')!.earn(`Deadwood Reblooms Knowledge ${topic}`));
    return true;
  }
}
