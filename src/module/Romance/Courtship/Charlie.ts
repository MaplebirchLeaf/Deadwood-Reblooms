const distance = 'deadwood-reblooms:distance';
const duet = 'deadwood-reblooms:duet';

export default class Charlie {
  public register(core: typeof maplebirch): void {
    core.npc.add({ nam: 'Charlie' }, { important: () => C.npc.Charlie.rapport >= 20 || !!core.get('Romance')?.courtship.together('Charlie') });
    core.npc.addStats({
      rapport: {
        position: 1,
        name: () => lanSwitch('Rapport', '默契'),
        value: () => T.npcData.rapport,
        maxValue: 60,
        activeIcon: 'img/misc/icon/romance/rapport.png',
        inactiveIcon: 'img/misc/icon/romance/rapport-empty.png',
        color: 'teal',
        requirements: () => T.npcData.nam === 'Charlie' && !(V.ivoryWraith.mimic.pcSawThrough && V.ivoryWraith.mimic.npc === 'Charlie') && core.get('Romance')!.courtship.familiar('Charlie')
      }
    });

    // 原版只在这两个反应段落里明确写了查里不悦。跨日后再上完一堂舞蹈课，才恢复私下往来。
    core.tool.addTo('Header', {
      passage: ['Dance Studio Introduction', 'Dance Studio Instructor', 'Dancing Lesson'],
      type: 'function',
      widget: 'deadwood-reblooms-charlie-lesson',
      func: () => {
        if (V.replayScene || V.statFreeze || V.frozenValues) return;
        const memory = core.npc.memory('Charlie');
        const today = Time.date.midnight.timeStamp;
        if (V.passage === 'Dancing Lesson') {
          const avoided = memory.recall(distance);
          if (V.danceStudio.stage >= 2 && avoided && avoided.at < today) memory.delete(distance);
        } else if (V.phase === (V.passage === 'Dance Studio Instructor' ? 2 : 3)) memory.record(distance, undefined, today);
      }
    });
  }

  public get free(): boolean {
    return !maplebirch.npc.memory('Charlie').has(distance);
  }

  public step(move: string): boolean {
    const memory = maplebirch.npc.memory('Charlie');
    if (!memory.record(duet, move, Time.date.midnight.timeStamp)) return false;
    if (move === 'class') V.danceStudio.anger--;
    else if (!['ask', 'watch', 'solo', 'rest'].includes(move)) {
      const charlie = C.npc.Charlie;
      charlie.rapport = Math.clamp(charlie.rapport + (move === 'rush' ? -10 : 10), 0, 60);
    }
    return true;
  }
}
