import Debug from '../../DeadwoodReblooms/Debug';
import Reactions from '../../DeadwoodReblooms/Reactions';
import lines from '@/assets/StreetLife/tables.yaml';
import type Raids from '../Raids';
import type { Id } from '../Raids';

const ticket = 'deadwood-reblooms:gold-claim';
type Claim = 'ticket' | 'cashier' | 'dealer' | 'agreed' | 'share' | 'staff' | 'kept' | 'repaid';

export default class Tables {
  public readonly reactions = new Reactions(lines);

  public constructor(private readonly raids: Raids) {}

  public get open(): boolean {
    return !!this.raids.street.core.get('Finance')?.casino.available && [3, 5].includes(Time.weekDay) && Time.hour >= 22 && V.StreetLife.raid?.step === 'plan' && this.raids.street.crew.ready;
  }

  public get difficulty(): number {
    const { casino } = this.raids.street.core.get('Finance')!;
    const raid = V.StreetLife.raid!;
    const discount = raid.id === 'box' ? (casino.cardsharp ? 200 : 0) : (raid.extra ? 100 : 0) + (this.raids.past('box') === 'wren' ? 200 : 0);
    return (raid.id === 'box' ? 500 : 800) + Math.floor(V.Finance.casino.suspicion / 20) * 100 - discount;
  }

  public box(result: 'landry' | 'marlow' | 'wren'): void {
    const raid = V.StreetLife.raid;
    if (raid?.id !== 'box' || raid.step !== 'case' || raid.stage || (result === 'wren' && !raid.wren)) return;
    const { core } = this.raids.street;
    const casino = core.get('Finance')!.casino;
    // 马洛亲眼见过盒子，但不知道玩家离场后把它交给了谁。
    core.npc.memory('Marlow').record('deadwood-reblooms:red-box', casino.night);
    if (raid.wren) core.npc.memory('Wren').record('deadwood-reblooms:red-box', result, 'seen');
    if (result === 'marlow') {
      C.npc.Marlow.love = Math.min(30, C.npc.Marlow.love + 2);
      this.raids.secure(result, 0);
      casino.leave();
    } else {
      if (result === 'wren') C.npc.Wren.trust = Math.min(300, C.npc.Wren.trust + 2);
      this.boxTheft();
      this.raids.secure(result);
    }
  }

  public boxTheft(): void {
    const { core } = this.raids.street;
    core.SugarCube.Wikifier.wikifyEval('<<crimeUp 1500 "thievery" "deadwood-reblooms:box">>');
    const casino = core.get('Finance')?.casino;
    if (!casino) return;
    V.Finance.casino.banned_night = casino.night;
    casino.leave();
  }

  public get claim() {
    const street = this.raids.street;
    const casino = street.core.get('Finance')?.casino;
    if (!street.available || !casino?.available || !casino.canReply || !this.raids.past('box')) return;
    const marlow = street.core.npc.memory('Marlow');
    const night = marlow.recall('deadwood-reblooms:red-box')?.data;
    if (typeof night !== 'number' || casino.night <= night) return;
    const seen = marlow.history(ticket).map(entry => entry.id);
    const last = seen.at(-1);
    const late = Time.hour >= 22 || Time.hour < 4;
    const receipt = seen.includes('cashier');
    const dealer = seen.includes('dealer');
    const full = receipt && dealer;
    const amount = full ? 300000 : 60000;
    const owed = amount - amount / 6;
    const looking = (last === 'ticket' || last === 'dealer' || last === 'cashier') && !full;
    const paid = last === 'staff' || last === 'share' || last === 'kept' || last === 'repaid';
    return {
      last,
      amount,
      late,
      paid,
      cashier: looking && !receipt,
      dealer: looking && !dealer && late,
      agree: looking && (receipt || dealer) && late,
      divide: !paid && late && (full || last === 'agreed'),
      owed,
      repayment: street.price(owed, 'pub')
    };
  }

  public settle(choice: Claim): void {
    const claim = this.claim;
    if (!claim || V.passage !== 'Deadwood Reblooms Street Gold Claim') return;
    const { last, cashier, dealer, agree, divide, owed, amount } = claim;
    const allowed = { ticket: !last, cashier, dealer, agreed: agree, share: divide, staff: divide, kept: divide, repaid: last === 'kept' && V.money >= claim.repayment };
    const { core } = this.raids.street;
    if (!allowed[choice] || !core.npc.memory('Marlow').record(ticket, undefined, choice)) return;
    const { Wikifier } = core.SugarCube;
    if (choice === 'share') Wikifier.wikifyEval(`<<money ${amount / 6} 'pub'>>`);
    if (choice === 'kept') Wikifier.wikifyEval(`<<money ${amount} 'pub'>><<crimeUp ${amount === 300000 ? 3000 : 1500} 'thievery'>>`);
    if (choice === 'repaid') {
      Wikifier.wikifyEval(`<<money ${-owed} 'pub' \`{cashOnly:true}\`>>`);
      core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Gold Claim Repaid');
    }
  }

  public raid(route: 'dealer' | 'quiet' | 'rush'): boolean {
    const raid = V.StreetLife.raid;
    if (raid?.id !== 'casino' || raid.step !== 'door' || raid.stage) return false;
    const { core } = this.raids.street;
    core.SugarCube.Wikifier.wikifyEval(route === 'rush' ? '<<pass 1>>' : '<<pass 5>>');
    const casino = core.get('Finance')?.casino;
    if (V.StreetLife.raid !== raid) return false;
    if (!this.raids.street.available || !casino?.available) {
      raid.step = 'plan';
      delete raid.extra;
      delete raid.wren;
      return false;
    }
    if (route === 'dealer' && core.npc.memory('Marlow').add('deadwood-reblooms:deceived')) C.npc.Marlow.love = Math.max(0, C.npc.Marlow.love - 4);
    raid.route = route;
    raid.alarm = route === 'rush' || (route === 'quiet' && !this.raids.check(this.difficulty)) ? 1 : 0;
    raid.step = 'stairs';
    raid.car = this.raids.car('connudatus')?.id;
    V.Finance.casino.banned_night = casino.night;
    V.Finance.casino.suspicion = 100;
    casino.leave();
    this.raids.report('casino');
    if (route === 'rush') core.SugarCube.Wikifier.wikifyEval('<<crimeUp 500 "destruction">>');
    return true;
  }

  public finish(result: 'warned' | 'saved' | 'abandoned'): void {
    const raid = V.StreetLife.raid;
    if (raid?.id !== 'casino' || raid.stage || raid.step !== (result === 'warned' ? 'door' : 'stairs')) return;
    const { core } = this.raids.street;
    if (result === 'warned') {
      core.npc.memory('Marlow').add('deadwood-reblooms:tipped-off');
      C.npc.Marlow.love = Math.min(30, C.npc.Marlow.love + 4);
      core.get('Finance')!.casino.leave();
    }
    const trust = { saved: 12, abandoned: -30, warned: -8 }[result];
    C.npc.Wren.trust = Math.clamp(C.npc.Wren.trust + trust, -100, 300);
    core.SugarCube.Wikifier.wikifyEval(`<<npcincr Wren love ${Math.sign(trust) * 3}>>`);
    const { rescue, price } = this.raids.terms.casino;
    this.raids.secure(result, { warned: 0, saved: rescue!, abandoned: price }[result]);
    if (result !== 'warned') core.get('DeadwoodReblooms')!.earn('Deadwood Reblooms Casino Heist');
  }

  public debug(id: Id, variant: string): string {
    const day = new DateTime(Time.year, 6, 12, 23, 55);
    Debug.date(day.addDays((3 + 7 - day.weekDay) % 7));
    V.id = 1;
    C.npc.Marlow.rage = 0;
    Memories.Wren.add('toldPcName');
    const { core } = this.raids.street;
    const { casino } = core.get('Finance')!;
    casino.enter();
    if (variant === 'claim') core.npc.memory('Marlow').record('deadwood-reblooms:red-box', casino.night - 1);
    Object.assign(V.Finance.casino, { banned_night: -1, wren_visit: id === 'box' || variant === 'wren', suspicion: 0 });
    if (id === 'casino') core.get('Transport')?.garage.add('pickup', 'connudatus');
    return 'Deadwood Reblooms Finance Casino';
  }
}
