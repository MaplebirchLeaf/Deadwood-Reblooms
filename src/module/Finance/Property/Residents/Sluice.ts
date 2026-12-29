import type RealEstate from '../RealEstate';

const key = 'deadwood-reblooms:sluice';
const confided = 'deadwood-reblooms:confided';
type Choice = 'tell' | 'key' | 'bolt' | 'glass' | 'seat' | 'yard' | 'wait' | 'letIn' | 'door';

export default class Sluice {
  constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {}

  // 答应回办公室喝茶不等于同意继续同住。每次重新谈妥后由玩家决定。
  public get paused(): boolean {
    const memory = this.core.npc.memory('Remy');
    return this.core.get('Romance')?.courtship.remy.terms === 'open' && memory.recall(key)?.id !== memory.recall('deadwood-reblooms:returned')?.at;
  }

  // 伦恩亲眼见过换锁，雷米要等玩家在骑术学校开口才知道。
  public get lock() {
    const last = this.core.npc.memory('Wren').recall(key);
    if (last?.data !== 'key') return;
    const handover = this.core.npc.memory('Remy').recall(key);
    if (!handover || handover.at < last.at) return 'changed';
    if (handover.data === 'old') return handover.at < Time.date.midnight.timeStamp ? 'ready' : 'today';
  }

  public invite(): void {
    if (!this.paused) return;
    const memory = this.core.npc.memory('Remy');
    memory.record(key, this.lock === 'ready' ? 'new' : undefined, memory.recall('deadwood-reblooms:returned')!.at);
  }

  public get remy(): boolean {
    const court = this.core.get('Romance')?.courtship;
    if (!court?.known('Remy') || !court.together('Remy') || !court.remy.privateVisit || this.paused) return false;
    if (V.alexFarm.stage >= 7 && V.alexFarm.assault.daysUntilNext === 0 && Time.hour >= 21) return false;
    return V.avery_mansion?.guest !== 'Remy' || !['party_prepare', 'party'].includes(V.avery_mansion.schedule);
  }

  public get scene() {
    const { estate, core } = this;
    const court = core.get('Romance')?.courtship;
    if (!court || estate.current?.id !== 'sluice' || !estate.life.available || estate.banquet.active || V.worn.face.type.includes('gag')) return;
    if ((Time.hour < 23 && Time.hour >= 5) || !court.together('Wren') || !court.together('Remy')) return;
    if (!estate.residents.members('sluice').includes('Remy') || !estate.household.home.some(person => person.id === 'Wren') || !estate.life.free('Wren', 10)) return;

    const wren = core.npc.memory('Wren');
    const last = wren.recall(key);
    if (last?.id === court.remy.evening) return;
    if (Memories.Remy.has('keptPcAtUndergroundFarm') && (court.remy.terms !== 'open' || this.paused)) {
      const stay = court.remy.stay;
      const told = wren.recall(confided);
      if (last && last.at >= (stay?.trackedStart ?? 0) && last.data !== 'tell' && last.at >= (told?.at ?? 0)) return;
      if (told && told.at >= (stay?.trackedStart ?? 0)) return 'told';
      return stay?.reasonStart === 'cardCheating' ? 'cards' : 'lock';
    }
    if (!estate.rural.present('Remy', 10)) return;
    if (court.remy.terms === 'open') {
      const invitation = core.npc.memory('Remy').recall(key)!;
      if (!last || last.at < invitation.at) {
        if (wren.has(confided)) return 'signal';
        if (invitation.data === 'new' && last?.data === 'key') return 'knock';
      }
    }

    // 没捎到的口信，伦恩不会拿来跟雷米讨价还价。
    const offer = wren.recall('deadwood-reblooms:carriage');
    if (offer && (!last || offer.at > last.at)) return offer.data as 'name' | 'horse' | 'rate';
    if (!last) return 'cart';
  }

  public settle(scene: string, choice: Choice): boolean {
    if (this.scene !== scene) return false;
    const wren = this.core.npc.memory('Wren');
    if (!wren.record(key, choice, this.core.get('Romance')!.courtship.remy.evening)) return false;
    if (choice === 'wait') this.core.get('Romance')!.courtship.wren.trust(5);
    if (choice === 'tell') wren.record(confided, undefined);
    if (choice === 'key') this.estate.residents.leave('Remy', 'sluice');
    return true;
  }
}
