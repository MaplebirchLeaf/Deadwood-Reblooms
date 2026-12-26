import talk from '@/assets/MoreTransformations/shrine-talk.yaml';

type Text = Record<'EN' | 'CN', string>;
type Topic = Record<'ask' | 'tell' | 'listen', { label: Text; text: Text }> & { intro: Text };

export interface ShrineState {
  daily: { harvest: boolean; flirt: boolean; bath_intrusion: '' | 'intruded' | 'apologised'; wish: boolean; sneak: boolean; shopping: '' | 'basket' | 'biscuits' };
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
  favour_result: string;
  favour_late: boolean;
  promise: number;
  walks: number;
  topic: string;
  scene: string;
  step: string;
  memory: string;
  action: string;
  donations: number;
  wish: {
    count: number;
    kind: string;
    day: number;
    ready: boolean;
    returned: boolean;
    shared: boolean;
    pledge: string;
  };
  harvests: number;
}

export default class Shrine {
  public readonly topics = maplebirch.yaml.load(talk) as Record<string, Topic>;

  /** 月羽只谈看得见的变化。镜中藏起的部件也不触发外貌对白。 */
  public get form(): string {
    const visible = isTransformationPartEnabled;
    if (visible('raven', 'wings') || visible('raven', 'plumage')) return 'raven';
    if (visible('bird', 'wings') || visible('bird', 'plumage')) return 'bird';
    if (visible('fallenAngel', 'wings')) return 'fallenangel';
    if (visible('angel', 'wings') || visible('angel', 'halo')) return 'angel';
    if (visible('demon', 'horns') || visible('demon', 'tail') || visible('demon', 'wings')) return 'demon';
    for (const type of ['wolf', 'cat', 'fox']) if (visible(type, 'ears') || visible(type, 'tail')) return type;
    return '';
  }

  public get topic(): string {
    const { helped, walks, topic } = V.MoreTransformations.shrine;
    const topics = ['shrine', 'birds', 'town', 'seasons', 'folklore'];
    const { love } = C.npc.Tsukihan;
    if (love >= 10) topics.push('personal');
    if (this.form) topics.push('feathers');
    if (love >= 30 && window.isLoveInterest('Tsukihan')) topics.push('together');
    const index = (Math.floor(Time.days) + helped + walks) % topics.length;
    return topics[index] === topic ? topics[(index + 1) % topics.length] : topics[index];
  }

  /** 只供月羽在场时判断能否做完眼前的事。入浴、用餐、采购或去庄园过夜前结束。 */
  public get minutes(): number {
    const { hour, minute, weekDay } = Time;
    let end: number;
    if (hour < 7) end = 7;
    else if (hour < 9) end = 9;
    else if (weekDay === 3 && hour < 10) end = 10;
    else if (hour < 12) end = 12;
    else if (hour === 12) end = 13;
    else if (hour < 16) end = 16;
    else if (hour === 16) end = 17;
    else if (hour < 18) end = 18;
    else if (hour < 20 && V.MoreTransformations.shrine.bathed_at < Math.floor(Time.date.timeStamp / 86400) * 86400) end = 20;
    else if (hour >= 22) end = 24 + 7;
    else end = maplebirch.get('Finance')?.realEstate.residents.members('lakeside').includes('Tsukihan') ? 21 : 22;
    return (end - hour) * 60 - minute;
  }
}
