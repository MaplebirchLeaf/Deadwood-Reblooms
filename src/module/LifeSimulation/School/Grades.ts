export default class Grades {
  public readonly honours = {
    science: () => V.scienceprojectwon === 1,
    maths: () => V.mathsprojectwon === 1,
    english: () => V.englishPlayWell === 1,
    history: () => V.LifeSimulation.history_project.status === 'won'
  };

  // 原版剧情会精确比较等级 4，S 只影响有效数值与成绩显示。
  public level(subject: string): number {
    const mark = V[subject + 'trait'];
    return mark === 4 && !V.alternateCharacter && !V.frozenValues && V.LifeSimulation.school.distinctions.includes(subject) ? 5 : mark;
  }

  public promote(): void {
    if (!V.LifeSimulation || V.alternateCharacter || V.frozenValues || V.statFreeze || V.replayScene || maplebirch.get('LifeSimulation')!.testing) return;
    const { distinctions, science_unfair } = V.LifeSimulation.school;
    for (const [subject, awarded] of Object.entries(this.honours)) {
      if (this.level(subject) !== 4 || V[subject + '_exam'] < 200 || !awarded()) continue;
      if (subject === 'science' && science_unfair) continue;
      distinctions.push(subject);
      V[subject + '_exam'] = 0;
      if (distinctions.length === 4) maplebirch.SugarCube.Wikifier.wikifyEval('<<earnFeat "Deadwood Reblooms Straight S">>');
    }
  }

  public demote(subject: string, output: DocumentFragment | HTMLElement): void {
    V.LifeSimulation.school.distinctions.delete(subject);
    new maplebirch.SugarCube.Wikifier(
      output,
      `<span class="red"><<lanSwitch "You lost your S in ${subject === 'english' ? 'English' : subject}." "你的${({ science: '科学', maths: '数学', english: '语文', history: '历史' } as Record<string, string>)[subject]}成绩不再是 S 级。">></span><br>`
    );
  }
}
