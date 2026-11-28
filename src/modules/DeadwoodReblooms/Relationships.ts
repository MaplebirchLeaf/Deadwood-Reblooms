export default class Relationships {
  /** 闲聊能让生人熟络。点击后只把原版实际增加或扣除的好感写回段落入口。 */
  public static conversation(name: string, change: number): boolean {
    const npc = C.npc[name];
    if (!npc || !Number.isFinite(npc.love) || V.replayScene || V.statFreeze || V.frozenValues) return false;
    if (change > 0 && npc.love >= 50) return true;
    const before = npc.love;
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<npcincr ${JSON.stringify(name)} love ${change}>>`);
    const entry = maplebirch.SugarCube.State.current?.variables as typeof V | undefined;
    const saved = entry && entry.NPCName[entry.NPCNameList.indexOf(name)];
    if (saved && saved !== npc) saved.love += npc.love - before;
    return true;
  }
}
