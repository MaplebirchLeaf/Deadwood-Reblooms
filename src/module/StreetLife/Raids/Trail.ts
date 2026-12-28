import yaml from '@/assets/StreetLife/trail.yaml';
import Debug from '../../DeadwoodReblooms/Debug';
import Reactions from '../../DeadwoodReblooms/Reactions';
import Rent from '../../DeadwoodReblooms/Rent';
import type Raids from '../Raids';
import type { Id } from '../Raids';

export default class Trail {
  public readonly reactions = new Reactions(yaml);

  public constructor(private readonly raids: Raids) {}

  public get site(): string | undefined {
    const job = V.StreetLife.raid;
    if (job?.step !== 'plan' || job.stage || !this.raids.street.crew.ready) return;
    switch (job.id) {
      case 'files':
        // 原版夜里卷帘门上锁。只走白天排队后的接待窗口。
        if (Time.hour >= 9 && Time.hour < 18 && Time.dayState !== 'night') return 'Town Hall Wait';
        break;
      case 'van':
        if (Time.hour >= 16 && Time.hour < 18 && !Time.isWeekEnd()) return 'Industrial Alleyways';
        break;
      case 'tools':
        if (Time.hour >= 9 && Time.hour < 17) return 'Docks';
    }
  }

  public get owner(): string {
    return Rent.evicted ? 'smugglers' : 'bailey';
  }

  public get cover(): string {
    if (this.raids.street.core.get('LifeSimulation') && V.LifeSimulation.school.role !== 'student') return 'school';
    return 'tray';
  }

  public get bag(): boolean {
    const carry = this.raids.street.core.get('Equipment')?.carry;
    return carry ? !!carry.bag && (carry.bag.deadwood_reblooms_contents?.filter(Boolean).length ?? 0) < carry.capacity.bag : V.worn.handheld.type.includes('bookbag');
  }

  public get difficulty(): number {
    const job = V.StreetLife.raid!;
    if (job.id === 'files') {
      if (job.route === 'dark') return 400;
      return job.route === 'school' || window.currentSkillValue('housekeeping') >= 400 ? 500 : 700;
    }
    const scout = Math.floor(this.raids.street.crew.score / 250) * 100;
    return 900 - scout - (this.raids.wren ? 100 : 0) - (this.raids.car('elk', 100) ? 200 : 0) + (this.raids.past('files') === 'missing' ? 100 : 0);
  }

  public lift(): void {
    const job = V.StreetLife.raid!;
    const files = job.id === 'files';
    if (job.step !== (files ? 'papers' : 'plan') || !this.raids.street.available) return;
    const success = this.raids.check(this.difficulty);
    if (!files) job.wren = this.raids.wren;
    job.step = success ? 'out' : 'spotted';
    this.raids.street.core.SugarCube.Wikifier.wikifyEval(`<<crimeUp ${files ? 200 : 1500} 'thievery' 'deadwood-reblooms:${job.id}'>>`);
  }

  public debug(id: Id, variant: string): string {
    const date = new DateTime(Time.year, 6, 12, id === 'van' ? 16 : variant === 'late' ? 17 : 11, 0);
    Debug.date(date.addDays((10 - date.weekDay) % 7));
    if (id === 'van') {
      this.raids.street.core.get('Transport')?.garage.add('pickup', 'elk');
      return 'Industrial Alleyways';
    }
    return id === 'tools' ? 'Docks' : 'Town Hall';
  }
}
