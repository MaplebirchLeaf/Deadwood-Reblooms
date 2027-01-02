const cargo = 'deadwood-reblooms:live-cargo';
const fare = 'deadwood-reblooms:carriage';
const stakes = { cover: 15, show: -10, wait: 5, quiet: 20, sell: -25, signal: 5, deal: 5, confide: 0, leave: 0 };

export default class Wren {
  public preInit(core: typeof maplebirch): void {
    core.tool.addTo('BeforeLinkZone', { passage: 'Smuggler Pub Wren', widget: "deadwood-reblooms-courtship-options 'Wren'" });
    core.tool.macro.before('smuggler_pub_wren', () => {
      if (V.replayScene || V.statFreeze || V.frozenValues) return;
      if (/^Smuggler Pub Wren Chat (Stand|Understand|Silent)$/.test(V.passage)) core.npc.memory('Wren').add(cargo);
      if (V.passage === 'Smuggler Pub Wren Chat Skulduggery') core.npc.memory('Wren').add('deadwood-reblooms:gem');
    });
  }

  public get remaining(): number {
    return ((V.wren.heist.tonight ? 19 : 21) - Time.hour) * 60 - Time.minute;
  }

  public get free(): boolean {
    return [1, 7].includes(Time.weekDay) && Time.dayState === 'dusk' && !maplebirch.get('StreetLife')?.jobs.moved && this.remaining >= 15;
  }

  public get reply(): string | undefined {
    const message = maplebirch.npc.memory('Remy').recall(fare);
    if (message && !maplebirch.npc.memory('Wren').has(fare)) return message.data as string;
  }

  public cards(): string {
    const memory = maplebirch.npc.memory('Wren');
    if (memory.recall('deadwood-reblooms:gem')?.count === 1) return 'gem';
    if (!memory.has('deadwood-reblooms:hand')) return 'cards';
    if (this.remaining >= 35 && C.npc.Wren.trust >= 0 && memory.add(cargo)) return 'cargo';
    return memory.has('deadwood-reblooms:dating') && C.npc.Wren.trust >= 0 ? 'partners' : 'wait';
  }

  public report(): boolean {
    const answer = this.reply;
    if (!answer) return false;
    maplebirch.npc.memory('Wren').record(fare, answer);
    this.trust(answer === 'name' ? -20 : answer === 'horse' ? 15 : 0);
    return true;
  }

  public hand(action: keyof typeof stakes): boolean {
    const memory = maplebirch.npc.memory('Wren');
    if (!memory.record('deadwood-reblooms:hand', action, Time.date.midnight.timeStamp)) return false;
    if (action === 'confide') memory.record('deadwood-reblooms:confided', undefined);
    if (action === 'quiet' || action === 'sell') memory.record('deadwood-reblooms:gem', action);
    this.trust(stakes[action]);
    return true;
  }

  public trust(change: number): void {
    C.npc.Wren.trust = Math.clamp(C.npc.Wren.trust + change, -100, 300);
  }
}
