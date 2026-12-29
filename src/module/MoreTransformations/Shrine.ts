import type MoreTransformations from '../MoreTransformations';
import talk from '@/assets/MoreTransformations/shrine-talk.yaml';
import Appearance from './Raven/Appearance';

type Text = Record<'EN' | 'CN', string>;
type Topic = Record<'ask' | 'tell' | 'listen', { label: Text; text: Text }> & { intro: Text };

export interface ShrineState {
  daily: { harvest: boolean; flirt: boolean; bath_intrusion: '' | 'intruded' | 'apologised'; sneak: boolean; shopping: '' | 'basket' | 'biscuits' };
  stage: number;
  feeds: number;
  forest: number;
  helped: number;
  work: number;
  prayer: number;
  rest: number;
  talk: number;
  tea: number;
  walk: number;
  kiss: number;
  sex: number;
  sex_total: number;
  feelings: number;
  close: number;
  confessed: boolean;
  home_invited: boolean;
  home_sneaking: boolean;
  home_time: number;
  home_action: string;
  rain_at: number;
  bathed_at: number;
  favour: number;
  favour_late: boolean;
  promise: number;
  walks: number;
  topic: string;
  scene: string;
  step: string;
  memory: string;
  donations: number;
  wish: {
    count: number;
    kind: string;
    day: number;
    status: 'none' | 'pending' | 'ready' | 'returned' | 'left' | 'used';
    shared: boolean;
  };
  harvests: number;
}

export default class Shrine {
  public readonly topics = maplebirch.yaml.load(talk) as Record<string, Topic>;

  constructor(private readonly forms: MoreTransformations) {}

  public get strawberries(): boolean {
    return (maplebirch.get('Countryside')?.inventory.available('strawberry') ?? V.foodstuff.strawberry?.amount) > 0 && !window.pcAreArmsBound('both');
  }

  public get inscribe(): boolean {
    const { wish } = V.MoreTransformations.shrine;
    return V.money >= 100 && wish.day !== this.forms.day && wish.status !== 'pending' && wish.status !== 'ready';
  }

  public fulfil(kind: 'peace' | 'study' | 'harvest'): void {
    const { stage, wish } = V.MoreTransformations.shrine;
    if (stage !== 3 || wish.kind !== kind || wish.status !== 'pending' || V.combat || V.statFreeze || V.frozenValues || V.replayScene || V.possessed || V.nextPassage || V.nextPassageCheck) return;
    if (kind !== 'peace' || this.forms.day > wish.day) wish.status = 'ready';
  }

  /** 月羽只谈看得见的变化。镜中藏起的部件也不触发外貌对白。 */
  public get form(): string {
    const visible = isTransformationPartEnabled;
    if (Appearance.visible('wings') || Appearance.visible('plumage')) return 'raven';
    if (visible('bird', 'wings') || visible('bird', 'plumage')) return 'bird';
    if (visible('whale', 'fins')) return 'fins';
    if (visible('fallenAngel', 'wings')) return 'fallen';
    if (visible('angel', 'wings')) return 'angel';
    if (visible('angel', 'halo') || visible('fallenAngel', 'halo')) return 'halo';
    if (visible('demon', 'horns')) return 'horns';
    if (visible('demon', 'wings')) return 'demon';
    for (const type of ['horse', 'wolf', 'cat', 'fox']) if (visible(type, 'ears')) return type;
    if (visible('whale', 'tail')) return 'flukes';
    for (const type of ['horse', 'wolf', 'cat', 'fox', 'demon']) if (visible(type, 'tail')) return 'tail';
    return '';
  }

  public get topic(): string {
    const { helped, walks, topic } = V.MoreTransformations.shrine;
    const topics = ['shrine', 'birds', 'town', 'seasons', 'folklore'];
    const { love } = C.npc.Tsukihan;
    if (love >= 10) topics.push('personal');
    if (this.form) topics.push('feathers');
    if (love >= 30 && window.isLoveInterest('Tsukihan')) topics.push('together');
    const index = (this.forms.day + helped + walks) % topics.length;
    return topics[index] === topic ? topics[(index + 1) % topics.length] : topics[index];
  }

  public get bath(): number {
    const { rain_at, bathed_at } = V.MoreTransformations.shrine;
    if (rain_at > bathed_at) return 18;
    return bathed_at < Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay) * TimeConstants.secondsPerDay ? 20 : -1;
  }

  /** 只供月羽在场时判断能否做完眼前的事。入浴、用餐、采购或去庄园过夜前结束。 */
  public get minutes(): number {
    const { hour, minute, weekDay } = Time;
    if (hour === this.bath && minute < 30) return 30 - minute;
    let end: number;
    if (hour < 7) end = 7;
    else if (hour < 9) end = 9;
    else if (weekDay === 3 && hour < 10) end = 10;
    else if (hour < 12) end = 12;
    else if (hour === 12) end = 13;
    else if (hour < 16) end = 16;
    else if (hour === 16) end = 17;
    else if (hour < 18) end = 18;
    else if (hour < 20 && this.bath === 20) end = 20;
    else if (hour >= 22) end = 24 + 7;
    else end = hour < 21 && maplebirch.get('Finance')?.realEstate.residents.members('lakeside').includes('Tsukihan') ? 21 : 22;
    return (end - hour) * 60 - minute;
  }
}
