import Sluice from './Residents/Sluice';
import type RealEstate from './RealEstate';
import type { RuralResidentProfile } from './Residents/Profiles';

type Table = { sitting: string; diners: string[] };
export type HouseholdMeal = Table & { dish: string };

export default class RuralHousehold {
  public readonly sluice: Sluice;

  constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {
    this.sluice = new Sluice(estate, core);
  }

  public home(id: string): boolean {
    return Object.values(this.estate.residents.config.rural).some(profile => profile.homes[0] === id);
  }

  private get interrupted(): boolean {
    return !!(V.combat || V.eventforced || V.possessed || V.nextPassage || V.nextPassageCheck || V.replayScene || V.statFreeze || V.frozenValues);
  }

  private get canVisitEden(): boolean {
    return !V.edenCaged && !V.edenCagedEscape && window.edenFreedomStatus() === 0;
  }

  // 邀请只接在原作的平静选项里，失约、守巢和农场遇袭仍走各自的事件。
  public canAsk(guest: RuralResidentProfile): boolean {
    if (V.passage !== guest.visit.invite_passage || this.interrupted) return false;
    switch (guest.id) {
      case 'Remy': {
        const court = this.core.get('Romance')?.courtship;
        return !!court?.together('Remy') && court.here('Remy') && court.remy.privateVisit;
      }
      case 'Alex':
        return C.npc.Alex.state === 'active' && !this.farmBusy && (Time.hour === 5 || (Time.hour >= 6 && Time.hour < 21 && V.alexFarm.workday?.alexTask === 'relax'));
      case 'Great Hawk':
        return V.bird?.state === 'home' && ['sing', 'groom'].includes(V.bird.activity) && !V.bird.lock && !V.bird.override;
      case 'Eden':
        return this.canVisitEden;
      case 'Tsukihan':
        return Time.hour >= 7 && Time.hour < 22 && this.core.npc.Schedule.schedules.get('Tsukihan')?.location === 'raven_shrine_house';
      case 'Gwylan':
        return C.npc.Gwylan.state === 'active' && this.core.npc.Schedule.get('Gwylan').location === 'shop' && !V.gwylan.annoyed && !V.robin.outings.inForestShop;
      case 'Black Wolf':
        return V.wolfstate === 'cave';
      default:
        return false;
    }
  }

  public refusal(name: string, others: readonly string[]): string | null {
    if ((name === 'Alex' && others.includes('Remy')) || (name === 'Remy' && others.includes('Alex'))) return name;
    if ((name === 'Eden' && others.includes('Gwylan')) || (name === 'Gwylan' && others.includes('Eden'))) {
      // 原版第三次联手救援时，伊甸才肯把玩家托付给格威岚。
      if ((V.gwylan.rescue.eden ?? 0) < 3 || !this.canVisitEden || V.daily.gwylan?.edenRescueFailed) return name;
    }
    return null;
  }

  public get farmBusy(): boolean {
    const { assault } = V.alexFarm;
    return assault.happenedWhilePcAway || (assault.daysUntilNext === 0 && Time.hour >= 21);
  }

  /** 歇脚跨过 0:00，仍算在到家的那一晚。 */
  private shift(name: string, minutes = 0): number | undefined {
    const hour = Time.hour;
    const day = Math.floor(Time.date.timeStamp / 86400);
    const before = (end: number) => minutes < ((end - hour + 24) % 24) * 60 - Time.minute;
    switch (name) {
      case 'Remy':
        if ((hour >= 23 || hour < 5) && before(5) && this.sluice.remy) return day - Number(hour < 5);
        break;
      case 'Alex':
        if (!this.farmBusy && C.npc.Alex.state === 'active' && (hour >= 22 || hour < 5) && before(5)) return day - Number(hour < 5);
        break;
      case 'Great Hawk':
        if (
          V.bird?.state === 'hunting' &&
          !V.bird.override &&
          (V.bird.injured ?? 0) <= 1 &&
          V.bird.timer > minutes &&
          Time.dayState !== 'night' &&
          new DateTime(Time.date).addMinutes(minutes).dayState !== 'night'
        )
          return day;
        break;
      case 'Eden':
        if (this.canVisitEden && V.daily.eden.hunting === 1 && hour >= 11 && hour < 15 && before(15)) return day;
        break;
      case 'Tsukihan':
        if (this.core.get('MoreTransformations') && C.npc.Tsukihan?.state === 'active' && (hour >= 21 || hour < 7) && before(7)) return day - Number(hour < 7);
        break;
      case 'Gwylan':
        if (C.npc.Gwylan.state === 'active' && !V.gwylan.annoyed && !V.gwylan?.hunting && !V.gwylan?.taken && this.core.npc.Schedule.get('Gwylan').location === 'sleep' && before(5))
          return day - Number(hour < 6);
        break;
      case 'Black Wolf':
        if (
          V.wolfstate === 'cave' &&
          V.huntstate === 'finished' &&
          !V.blackWolf.hunt.stayedAtCave &&
          !V.daily.blackWolf.patrolTonight &&
          Time.dayState === 'night' &&
          new DateTime(Time.date).addMinutes(minutes).dayState === 'night'
        )
          return day - Number(hour < 6);
    }
  }

  public present(name: string, minutes = 0): boolean {
    const home = this.estate.residents.config.rural[name]?.homes[0];
    if (!V.Finance?.real_estate || !home || !this.estate.residents.allows(home) || !this.estate.residents.members(home).includes(name)) return false;
    return this.shift(name, minutes) !== undefined;
  }

  public get table(): (Table & { dishes: string[] }) | undefined {
    if (V.passage !== 'Deadwood Reblooms Property Reception Room' || this.estate.current?.id !== 'lakeside' || !this.estate.residents.allows('lakeside')) return;
    if (this.interrupted || V.stress >= V.stressmax || V.worn.face.type.includes('gag') || window.pcAreArmsBound('both')) return;
    if (!this.estate.facilities.some(room => room.id === 'reception') || (this.estate.banquet.active && V.Finance.real_estate.banquet.property === 'lakeside')) return;

    const diners = this.estate.residents.occupants('lakeside').filter(name => this.shift(name) !== undefined);
    if (!diners.length || diners.some(name => this.shift(name, 20) === undefined)) return;
    const lunch = diners.includes('Eden');
    // 夜宵跟随住户回家的那一晚。伊甸与木屋共用原版的午饭记录。
    const day = this.shift(diners[0]);
    const sitting = `${day}:${lunch ? 'lunch' : 'supper'}`;
    const previous = V.Finance.real_estate.management.lakeside?.meal?.sitting;
    if (lunch ? V.daily.eden.lunch === 1 : previous === sitting) return;
    const portions = diners.length + 1;
    const dishes = this.estate.life.dishes(portions).filter(key => setup.foodstuff[key].recipe);
    if (V.halloween === 1 && Time.monthDay === 31 && this.estate.life.dishes(portions, true).includes('pumpkin_drink')) dishes.push('pumpkin_drink');
    return { sitting, diners, dishes };
  }

  public serve(dish: string, shown: Table): HouseholdMeal | undefined {
    const table = this.table;
    if (!table || table.sitting !== shown.sitting || table.diners.length !== shown.diners.length || !table.diners.every(name => shown.diners.includes(name)) || !table.dishes.includes(dish)) return;
    const meal = { sitting: table.sitting, diners: table.diners, dish };
    this.estate.managementFor('lakeside').meal = meal;
    if (meal.diners.includes('Eden')) V.daily.eden.lunch = 1;
    return meal;
  }

  public available(name: string): boolean {
    const guest = this.estate.residents.config.rural[name];
    if (!guest || this.interrupted || this.estate.current?.id !== guest.homes[0] || !this.present(name, 10)) return false;
    const room = guest.visit.rest ? 'Deadwood Reblooms Property Outdoor' : 'Deadwood Reblooms Property Home';
    return V.passage === room && this.estate.managementFor(guest.homes[0]).affection_days[name] !== this.shift(name);
  }

  public spend(name: string): boolean {
    if (!this.available(name)) return false;
    const guest = this.estate.residents.config.rural[name];
    this.estate.managementFor(guest.homes[0]).affection_days[name] = this.shift(name)!;
    if (!guest.visit.rest) this.estate.residents.bond(name);
    return true;
  }
}
