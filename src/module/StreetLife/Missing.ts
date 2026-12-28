import type StreetLife from '../StreetLife';

export type Slip = 'docks' | 'worker' | 'held' | 'Grant' | 'clerk' | 'wages' | 'witness' | 'Landry' | 'returned' | 'closed';

const receipt = 'deadwood-reblooms:receipt';

export default class Missing {
  public constructor(private readonly street: StreetLife) {}

  // 收货人从另一捆货单里翻出这张。玩家送来的货已经结清。
  public open(): void {
    V.StreetLife.slip ??= 'docks';
  }

  public get hint(): boolean {
    return this.street.core.npc.memory('Wren').has(receipt);
  }

  public get next(): boolean {
    const { slip } = V.StreetLife;
    if (slip !== 'Grant' && slip !== 'Landry') return false;
    const signed = this.street.core.npc.memory(slip).recall(receipt);
    return !!signed && signed.at < new DateTime(Time.year, Time.month, Time.monthDay, 0, 0).timeStamp;
  }

  public give(name: 'Landry' | 'Grant', discreet = false): void {
    const street = this.street;
    if (V.StreetLife.slip !== 'held' || !street.available) return;
    if (name === 'Grant') {
      if (V.passage !== 'Deadwood Reblooms Street Grant' || !street.grant || street.wanted || !street.cooperating || (discreet && !this.hint)) return;
      C.npc.Grant.love = Math.min(100, C.npc.Grant.love + (discreet ? 1 : 2));
    } else {
      if (V.passage !== 'Deadwood Reblooms Street Terms' || !street.landry) return;
      street.reputation += 2;
    }
    V.StreetLife.slip = name;
    street.core.npc.memory(name).record(receipt, discreet);
  }

  public file(signed: boolean): void {
    const street = this.street;
    const { slip } = V.StreetLife;
    if (V.passage !== 'Deadwood Reblooms Street Fittings' || (slip !== 'wages' && slip !== 'witness') || !street.available || !street.grant || street.wanted || !street.cooperating) return;
    const grant = street.core.npc.memory('Grant');
    const gate = grant.recall(receipt)?.data;
    if (typeof gate !== 'boolean') return;
    if (grant.record(receipt, { gate, wages: !gate && slip === 'wages', signed }, 'closed')) V.StreetLife.slip = 'closed';
  }
}
