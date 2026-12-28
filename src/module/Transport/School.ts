import yaml from '@/assets/Transport/school.yaml';
import type Transport from '../Transport';
import type { VehicleModel } from './Garage';

type Category = Exclude<VehicleModel['kind'], 'bicycle'>;
type Course = 'apply' | 'collect' | 'study' | 'theory' | 'cbt' | 'drive' | 'ride' | 'module_1' | 'car_test' | 'bike_test';

interface Training {
  study: number;
  theory: boolean;
  practice: number;
  licensed: boolean;
}

export interface SchoolState {
  provisional: { ready_day: number; issued: boolean };
  test_day: number;
  motorcycle: Training & { cbt_completed: boolean; module_1: boolean };
  motor_vehicle: Training;
}

interface Lesson {
  name: [string, string];
  icon: string;
  minutes: number;
  fee: number;
  saturday?: number;
  practical?: boolean;
  exam?: boolean;
}

const lessons = maplebirch.yaml.load(yaml) as Record<Course, Lesson>;

export default class School {
  public constructor(private readonly transport: Transport) {}

  public open(minutes = 0): boolean {
    return Time.weekDay !== 1 && Time.hour >= 9 && Time.hour < 17 && Time.hour * 60 + Time.minute + minutes < 17 * 60;
  }

  public qualified(model: VehicleModel): boolean {
    const { school } = this.transport.state;
    return model.kind === 'bicycle' || school[model.kind].licensed || (model.kind === 'motorcycle' && model.learner && school.provisional.issued && school.motorcycle.cbt_completed);
  }

  public get practical(): boolean {
    return !Weather.isSnow && Weather.precipitation !== 'snow' && !(Weather.precipitation === 'rain' && Weather.precipitationIntensity >= 2);
  }

  public get fit(): boolean {
    return this.transport.core.passage.title === 'Deadwood Reblooms Transport School' && this.transport.ready && V.id > 0 && V.drunk <= 0 && V.drugged <= 0 && !V.worn.feet.type.includes('shackle');
  }

  public courses(kind: Category) {
    const { school, driving } = this.transport.state;
    const { provisional, motorcycle } = school;
    const bike = kind === 'motorcycle';
    const record = school[kind];
    const choices: Course[] = [];
    if (!provisional.issued) {
      if (provisional.ready_day < 0) choices.push('apply');
      else if (Time.days >= provisional.ready_day) choices.push('collect');
    } else if (!record.licensed) {
      if (!record.theory) {
        if (record.study < 3) choices.push('study');
        choices.push('theory');
      }
      if (bike && !motorcycle.cbt_completed) choices.push('cbt');
      else {
        if (record.practice < 1000 || driving < 1000) choices.push(bike ? 'ride' : 'drive');
        if (record.theory && record.practice >= 200 && driving >= 300) choices.push(!bike ? 'car_test' : motorcycle.module_1 ? 'bike_test' : 'module_1');
      }
    }
    return choices.map(id => {
      const lesson = lessons[id];
      const fee = Time.weekDay === 7 ? (lesson.saturday ?? lesson.fee) : lesson.fee;
      const available = this.open(lesson.minutes - 1) && (!lesson.exam || school.test_day !== Time.days) && (!lesson.practical || this.practical) && (!fee || this.transport.canPay(fee));
      return { ...lesson, id, fee, available };
    });
  }

  public attend(kind: Category, id: Course, passed = false): void {
    if (!this.fit) return;
    const lesson = this.courses(kind).find(course => course.id === id);
    if (!lesson?.available) return;
    const { school } = this.transport.state;
    const day = Time.days;
    Time.pass(lesson.minutes * 60);
    if (day !== Time.days || !this.fit || school !== this.transport.state.school || (lesson.practical && !this.practical)) return;
    if (lesson.fee && !this.transport.pay(lesson.fee)) return;
    const record = school[kind];
    if (lesson.exam) school.test_day = day;
    if (id === 'apply') school.provisional.ready_day = day + 1;
    else if (id === 'collect') school.provisional.issued = true;
    else if (id === 'study') record.study++;
    else if (id === 'theory') record.theory = this.transport.core.get('DeadwoodReblooms')!.random.int(1, 100) <= 35 + record.study * 20;
    else if (id === 'module_1') {
      const chance = Math.min(95, 20 + (record.practice + this.transport.state.driving) / 20);
      school.motorcycle.module_1 = this.transport.core.get('DeadwoodReblooms')!.random.int(1, 100) <= chance;
    } else if (id === 'car_test' || id === 'bike_test') record.licensed = passed;
    else {
      const gain = id === 'cbt' ? 150 : 70;
      record.practice = Math.min(1000, record.practice + gain);
      this.transport.state.driving = Math.min(1000, this.transport.state.driving + gain);
      if (id === 'cbt') school.motorcycle.cbt_completed = true;
    }
  }
}
