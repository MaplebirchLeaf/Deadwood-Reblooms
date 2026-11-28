import source from '@/assets/finance/property/neighbours.yaml';
import type RealEstate from './RealEstate';

type Words = [string, string];
type Neighbour = { home: string; name: Words; rest?: Words; offer: Words; agree: Words; presence: Words; action: Words; scene: Words };
type Table = { sitting: string; diners: string[] };
export type HouseholdMeal = Table & { dish: string };

export default class RuralHousehold {
  private entries?: Record<string, Neighbour>;

  constructor(
    private readonly estate: RealEstate,
    private readonly core: typeof maplebirch
  ) {}

  public get people(): Record<string, Neighbour> {
    return (this.entries ??= this.core.yaml.load(source) as Record<string, Neighbour>);
  }

  public home(id: string): boolean {
    return id === 'sluice' || id === 'lakeside';
  }

  public bonded(name: string): boolean {
    if (name === 'Remy') return V.Countryside?.remy?.romance === true;
    if (name === 'Tsukihan' && !V.MoreTransformations?.shrine?.home_invited) return false;
    return !!this.people[name] && window.isLoveInterest(name);
  }

  private get interrupted(): boolean {
    return !!(V.combat || V.eventforced || V.possessed || V.nextPassage || V.nextPassageCheck || V.replayScene || V.statFreeze || V.frozenValues);
  }

  private get canVisitEden(): boolean {
    return !V.edenCaged && !V.edenCagedEscape && window.edenFreedomStatus() === 0;
  }

  // 邀请只接在原作的平静选项里；失约、守巢和农场遇袭仍走各自的事件。
  public canAsk(name: string): boolean {
    const guest = this.people[name];
    if (!V.Finance?.real_estate || !guest || !this.bonded(name) || !this.estate.canInviteTo(guest.home) || this.interrupted || this.estate.members(guest.home).includes(name)) return false;
    switch (name) {
      case 'Remy':
        return V.passage === 'Deadwood Reblooms Remy Daily' && this.core.get('Countryside')?.remy.canDaily === true;
      case 'Alex':
        return V.passage === 'Farm Cottage' && C.npc.Alex.state === 'active' && !this.farmBusy && (Time.hour === 5 || (Time.hour >= 6 && Time.hour < 21 && V.farm_work?.alex === 'relax'));
      case 'Great Hawk':
        return V.passage === 'Bird Tower Perch' && V.bird?.state === 'home' && ['sing', 'groom'].includes(V.bird.activity) && !V.bird.lock && !V.bird.override;
      case 'Eden':
        return V.passage === 'Cabin Eden Actions' && this.canVisitEden;
      case 'Tsukihan':
        return V.passage === 'Deadwood Reblooms Raven Shrine Room' && this.core.npc.Schedule.location.Tsukihan === 'raven_shrine_house' && Time.hour >= 7 && Time.hour < 22;
      case 'Gwylan':
        return V.passage === 'Gwylan Talk Shop' && C.npc.Gwylan.state === 'active' && window.gwylanSchedule() === 'shop' && !V.gwylan?.punishment && !V.robin_in_forest_shop;
      case 'Black Wolf':
        return V.passage === 'Wolf Relax' && V.wolfstate === 'cave';
      default:
        return false;
    }
  }

  public invite(name: string): 'joined' | 'conflict' | 'full' | undefined {
    if (!this.canAsk(name)) return;
    const { home, rest } = this.people[name];
    const others = this.estate.members(home);
    if (!rest && this.estate.occupants(home).length >= this.estate.properties.find(property => property.id === home)!.resident_capacity) return 'full';
    if (others.some(other => (name === 'Alex' && other === 'Remy') || (name === 'Remy' && other === 'Alex'))) return 'conflict';
    if ((name === 'Eden' && others.includes('Gwylan')) || (name === 'Gwylan' && others.includes('Eden'))) {
      // 原版第三次联手救援时，伊甸才肯把玩家托付给格威岚。
      if ((V.gwylanRescue?.eden ?? 0) < 3 || !this.canVisitEden || V.daily.gwylan?.edenRescueFailed) return 'conflict';
    }
    this.estate.state.residents[home] = [...others, name];
    return 'joined';
  }

  private get farmBusy(): boolean {
    return !!V.farm_attacked || (V.farm_attack_timer === 0 && Time.hour >= 21);
  }

  /** 以这次歇脚开始的那天记账，夜里十二点不会多出一次陪伴。 */
  private shift(name: string): number | undefined {
    const hour = Time.hour;
    const day = Math.floor(Time.date.timeStamp / 86400);
    switch (name) {
      case 'Remy':
        if (this.core.get('Countryside') && !this.farmBusy && !this.core.get('Countryside')?.remy.inLabour && (hour >= 23 || hour < 5)) return day - Number(hour < 5);
        break;
      case 'Alex':
        if (!this.farmBusy && C.npc.Alex.state === 'active' && (hour >= 22 || hour < 5)) return day - Number(hour < 5);
        break;
      case 'Great Hawk':
        if (V.bird?.state === 'hunting' && !V.bird.override && (V.bird.injured ?? 0) <= 1 && V.bird.timer > 0 && Time.dayState !== 'night') return day;
        break;
      case 'Eden':
        if (this.canVisitEden && V.daily.eden.hunting === 1 && hour >= 11 && hour < 15) return day;
        break;
      case 'Tsukihan':
        if (this.core.get('MoreTransformations') && C.npc.Tsukihan?.state === 'active' && (hour >= 21 || hour < 7)) return day - Number(hour < 7);
        break;
      case 'Gwylan':
        if (C.npc.Gwylan.state === 'active' && !V.gwylan?.punishment && !V.gwylan?.hunting && !V.gwylan?.taken && window.gwylanSchedule() === 'sleep') return day - Number(hour < 6);
        break;
      case 'Black Wolf':
        if (V.wolfstate === 'cave' && V.huntstate === 'finished' && !V.blackWolfNotHunting && !V.wolfcavepatrolchance && Time.dayState === 'night') return day - Number(hour < 6);
    }
  }

  public present(name: string): boolean {
    const home = this.people[name]?.home;
    if (!V.Finance?.real_estate || !home || !this.estate.canInviteTo(home) || !this.estate.members(home).includes(name)) return false;
    return this.shift(name) !== undefined;
  }

  public get table(): (Table & { dishes: string[]; afterLunch: boolean }) | undefined {
    if (V.passage !== 'Deadwood Reblooms Property Reception Room' || this.estate.current?.id !== 'lakeside' || !this.estate.canInviteTo('lakeside')) return;
    if (this.interrupted || V.stress >= V.stressmax || V.worn.face.type.includes('gag') || window.pcAreArmsBound('both')) return;
    if (!this.estate.facilities.some(room => room.id === 'reception') || (this.estate.banquet.active && this.estate.banquet.state.property === 'lakeside')) return;

    const diners = this.estate.occupants('lakeside').filter(name => this.shift(name) !== undefined);
    if (!diners.length) return;
    const lunch = diners.includes('Eden');
    // 夜宵跟随住户回家的那一晚。伊甸与木屋共用原版的午饭记录。
    const day = this.shift(diners[0]);
    const sitting = `${day}:${lunch ? 'lunch' : 'supper'}`;
    const previous = this.estate.state.management.lakeside?.meal?.sitting;
    if (previous === sitting || (lunch && V.daily.eden.lunch === 1)) return;
    const dishes = this.estate.life.dishes(diners.length + 1).filter(key => setup.foodstuff[key].recipe && !setup.foodstuff[key].food?.tags?.includes('aphrodisiac'));
    return { sitting, diners, dishes, afterLunch: !lunch && previous === `${day}:lunch` };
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
    const guest = this.people[name];
    if (!guest || this.interrupted || this.estate.current?.id !== guest.home || !this.present(name)) return false;
    const room = guest.rest ? 'Deadwood Reblooms Property Outdoor' : 'Deadwood Reblooms Property Home';
    return V.passage === room && this.estate.managementFor(guest.home).affection_days[name] !== this.shift(name);
  }

  public spend(name: string): boolean {
    if (!this.available(name)) return false;
    this.estate.managementFor(this.people[name].home).affection_days[name] = this.shift(name)!;
    return true;
  }
}
