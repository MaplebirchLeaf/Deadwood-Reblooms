import type Robin from '../../Robin';

export default class Meeting {
  public constructor(private readonly robin: Robin) {}
  public get venue(): 'townhall' | 'shop' {
    return ['planning', 'inspected'].includes(V.Romance.robin.shop_stage) ? 'townhall' : 'shop';
  }

  private get ready(): boolean {
    const { shop, shop_stage, shop_application_day, shop_inspection_day } = V.Romance.robin;
    return !shop && shop_stage !== 'none' && (shop_stage !== 'site' || Time.days > shop_application_day) && (shop_stage !== 'inspected' || Time.days > shop_inspection_day);
  }

  private get free(): boolean {
    return this.ready && this.robin.schedule.ready && !V.combat && !V.possessed && !V.nextPassage && !V.nextPassageCheck && !V.eventforced && V.exposed <= 0 && V.stress < V.stressmax;
  }

  // 办证要先排原版的二十分钟队。看铺、验店、开业分别留出店内的时间。
  public get start(): number {
    if (Time.schoolDay) return 16;
    if (this.robin.temple.member && Time.weekDay === 1) return 14;
    return 9;
  }

  public get end(): number {
    if (this.venue === 'townhall' || Time.schoolDay) return 17;
    if (V.englishPlay === 'ongoing' && V.englishPlayDays === 0) return 17;
    if (V.Romance.robin.shop_stage !== 'permitted') return 18;
    return this.robin.temple.member && Time.weekDay === 1 && V.Romance.robin.temple.vigil_result !== 'passed' ? 20 : 21;
  }

  public get available(): boolean {
    if (!this.free || Time.hour < 7 || Time.hour >= this.end || maplebirch.npc.Schedule.get('Robin').location !== 'orphanage') return false;
    const outing = this.robin.core.get('Finance')?.realEstate.outings;
    const stage = V.Romance.robin.shop_stage;
    const duration = stage === 'planning' ? 40 : stage === 'inspected' ? 20 : stage === 'applied' ? 0 : 180;
    const start = Math.max(this.start * 60, Time.hour * 60 + Time.minute);
    return (
      start + duration < this.end * 60 &&
      !V.robin.locationOverride?.during?.some((hour: number) => hour >= Time.hour) &&
      !(outing?.live && V.Finance.real_estate.outings.plan?.name === 'Robin' && V.Finance.real_estate.outings.plan.at < Time.date.midnight.addDays(1).timeStamp) &&
      !(V.halloween === 1 && Time.monthDay === 31)
    );
  }

  public get solo(): boolean {
    if (Time.hour < this.start || Time.hour + 1 >= this.end || C.npc.Robin.dom < 60 || C.npc.Robin.trauma >= 50 || !this.available) return false;
    switch (V.Romance.robin.shop_stage) {
      case 'planning':
        return this.robin.shop.canPaySetup(500);
      case 'applied':
        return C.npc.Robin.dom >= 70 && this.robin.shop.canPaySetup(1500);
      case 'inspected':
        return true;
      default:
        return false;
    }
  }

  public get booked(): boolean {
    const override = V.robin.locationOverride;
    return this.ready && override?.location === this.venue && override.during.some((hour: number) => hour >= Time.hour);
  }

  public get here(): boolean {
    return this.free && this.booked && Time.hour >= this.start && Time.hour < this.end && maplebirch.npc.Schedule.get('Robin').location === this.venue;
  }

  public finish(): void {
    if (V.robin.locationOverride?.location === this.venue) delete V.robin.locationOverride;
  }
}
