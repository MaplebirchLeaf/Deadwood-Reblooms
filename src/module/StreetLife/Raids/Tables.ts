import Debug from '../../DeadwoodReblooms/Debug';
import Reactions from '../../DeadwoodReblooms/Reactions';
import lines from '@/assets/StreetLife/tables.yaml';
import type Raids from '../Raids';
import type { Id } from '../Raids';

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
    if (raid.wren) core.npc.memory('Wren').record('deadwood-reblooms:red-box', result, 'seen');
    if (result === 'marlow') {
      C.npc.Marlow.love = Math.min(30, C.npc.Marlow.love + 2);
      this.raids.secure(result, 0);
    } else {
      if (result === 'wren') C.npc.Wren.trust = Math.min(300, C.npc.Wren.trust + 2);
      V.Finance.casino.banned_night = casino.night;
      core.SugarCube.Wikifier.wikifyEval('<<crimeUp 1500 "thievery" "deadwood-reblooms:box">>');
      this.raids.secure(result);
    }
    casino.leave();
  }

  public raid(route: 'dealer' | 'quiet' | 'rush'): void {
    const raid = V.StreetLife.raid;
    if (raid?.id !== 'casino' || raid.step !== 'door') return;
    const { core } = this.raids.street;
    const casino = core.get('Finance')!.casino;
    if (route === 'dealer' && core.npc.memory('Marlow').add('deadwood-reblooms:deceived')) C.npc.Marlow.love = Math.max(0, C.npc.Marlow.love - 4);
    raid.route = route;
    raid.alarm = route === 'rush' || (route === 'quiet' && !this.raids.check(this.difficulty)) ? 1 : 0;
    raid.step = 'stairs';
    raid.car = this.raids.car('connudatus')?.id;
    V.Finance.casino.banned_night = casino.night;
    V.Finance.casino.suspicion = 100;
    casino.leave();
    core.SugarCube.Wikifier.wikifyEval('<<crimeUp 3000 "thievery" "deadwood-reblooms:casino">>' + (route === 'rush' ? '<<crimeUp 500 "destruction">>' : ''));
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
    Object.assign(V.Finance.casino, { banned_night: -1, wren_visit: id === 'box' || variant === 'wren', suspicion: 0 });
    if (id === 'casino') core.get('Transport')?.garage.add('pickup', 'connudatus');
    return 'Deadwood Reblooms Finance Casino';
  }
}
