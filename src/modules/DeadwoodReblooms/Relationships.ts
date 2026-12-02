export default class Relationships {
  /** 只接管模组剧情用到、原版 npcincr 未开放的属性。 */
  public static init(core: typeof maplebirch): void {
    const lust: string[] = [];
    const romance = core.get('Romance');
    if (romance || core.get('StreetLife') || core.get('Finance')) lust.push('Wren');
    if (romance || core.get('Finance')) lust.push('Remy');
    if (core.get('LifeSimulation')) lust.push('Doren');
    const shrine = core.get('MoreTransformations');
    if (shrine) lust.push('Tsukihan');
    if (!lust.length) return;

    core.tool.wrap(
      'npcincr',
      function (next) {
        const [name, stat, amount] = this.args;
        if (!(stat === 'lust' && lust.includes(name)) && !(shrine && name === 'Tsukihan' && stat === 'love')) return next();
        const npc = C.npc[name];
        if (!npc || !Number.isFinite(amount)) return next();
        const multiplier = V.valentines && Time.monthDay === 14 && setup.loveInterestNpc.includes(name) ? 2 : 1;
        npc[stat] += amount * multiplier;
        new core.SugarCube.Wikifier(this.output, '<<relationshipClamp>>');
      },
      'storyinit'
    );
    core.tool.wrap(
      'relationshipClamp',
      function (next) {
        const output = next();
        for (const name of lust) {
          const npc = C.npc[name];
          if (npc) npc.lust = Math.clamp(npc.lust, 0, 100);
        }
        if (shrine && C.npc.Tsukihan) C.npc.Tsukihan.love = Math.clamp(C.npc.Tsukihan.love, 0, 100);
        return output;
      },
      'storyinit'
    );
  }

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
