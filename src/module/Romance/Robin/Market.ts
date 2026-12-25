import type Robin from '../Robin';

export default class RobinMarket {
  public constructor(private readonly robin: Robin) {}
  public get interrupted(): boolean {
    const balloon = V.balloonStand?.robin;
    return (balloon?.status === 'helped' || balloon?.status === 'sabotaged') && balloon.talked === false && V.robin.money.balloonStandDaysUntilTalk === 0;
  }

  public get canTalk(): boolean {
    if (this.robin.core.passage.title !== "Robin's Lemonade Help" || Time.hour < 17 || maplebirch.npc.memory('Wren').has('deadwood-reblooms:robinStall') || V.Romance.robin.shop) return false;
    if (!this.robin.available || C.npc.Robin.trauma >= 40 || !Memories.Wren.has('toldPcName')) return false;
    if (V.nextPassage || V.nextPassageCheck || V.eventforced || V.combat || V.possessed || V.replayScene || V.statFreeze || V.frozenValues) return false;
    const wren = C.npc.Wren;
    return (
      wren?.init === 1 &&
      wren.state === 'active' &&
      !this.robin.core.get('Finance')?.casino.wrenExpected &&
      !(Memories.Wren.has('metPcAtSmugglerPub') && [1, 7].includes(Time.weekDay) && Time.dayState === 'dusk')
    );
  }

  public talk(): boolean {
    if (!this.canTalk) return false;
    maplebirch.npc.memory('Wren').add('deadwood-reblooms:robinStall');
    return true;
  }
}
