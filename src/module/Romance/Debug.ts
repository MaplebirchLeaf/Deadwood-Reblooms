import Debug from '../DeadwoodReblooms/Debug';

export default function preview(scene: string): string {
  Debug.stop();
  const home = scene === 'home' || scene === 'unease';
  const before = clone({
    robin: V.robin,
    romance: V.Romance.robin,
    money: V.money,
    npc: C.npc.Robin,
    adrian: C.npc.Adrian,
    estate: home ? V.Finance.real_estate : undefined,
    offence: V.Finance.adrian.last_offence,
    balloon: V.balloonStand.robin,
    daily: V.daily.robin,
    memories: V.npcMemories.Robin
  });
  Debug.start(home ? 'RobinHome' : 'Robin', /^(Robin's (Room Entrance|Lemonade)|Robin (Options|Chocolate)|Deadwood Reblooms (Robin |Property ))/, () => {
    V.robin = before.robin;
    V.Romance.robin = before.romance;
    V.money = before.money;
    Object.assign(C.npc.Robin, before.npc);
    V.balloonStand.robin = before.balloon;
    V.daily.robin = before.daily;
    V.npcMemories.Robin = before.memories;
    if (home) {
      V.Finance.real_estate = before.estate!;
      V.Finance.adrian.last_offence = before.offence;
      Object.assign(C.npc.Adrian, before.adrian);
    }
  });
  maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Robin'>>");
  Object.assign(C.npc.Robin, { state: 'active', love: 60, dom: 55, trauma: 0 });
  V.robin.hurt.daysLeft = 0;
  V.robin.punishment.current = 'none';
  V.balloonStand.robin.status = 'open';
  V.robin.money.savings = 900;
  V.robin.rent.pcPaysForRobin = false;
  V.robin.rent.missedPayments = 0;
  V.robin.christmas.invitedPcToUnwrap = false;
  V.money = Math.max(V.money, 100000);
  Object.assign(V.Romance.robin, { lemonade: 0, chocolate: 1, helped: ['lemonade', 'chocolate'], loan: 0 });
  if (home) {
    Time.setTime(19, 15);
    V.Finance.adrian.last_offence = '';
    delete V.robin.locationOverride;
    V.robin.stayedUp = undefined;
    maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Adrian'>>");
    Object.assign(C.npc.Adrian, { state: 'active', love: 60, rage: scene === 'unease' ? 12 : 0 });
    const estate = maplebirch.get('Finance')!.realEstate;
    estate.state.owned.high = true;
    delete estate.state.management.high;
    estate.state.residents = { high: ['Robin', 'Adrian'] };
    estate.visit('high');
    return 'Deadwood Reblooms Property Household';
  }
  if (scene === 'plans') {
    Time.setTime(18, 15);
    maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Robin>><<person1>>');
    V.robin.locationOverride = { location: 'orphanage', during: [18, 19, 20] };
    return 'Robin Options';
  }
  Time.setTime(12, 0);
  V.robin.locationOverride = { location: scene === 'chocolate' ? 'park' : 'beach', during: [12, 13, 14, 15, 16] };
  if (scene === 'savings') return "Robin's Room Entrance";
  V.Romance.robin[scene] = 2;
  return scene === 'chocolate' ? 'Robin Chocolate' : "Robin's Lemonade";
}
