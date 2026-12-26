import Debug from '../DeadwoodReblooms/Debug';
import type Breakthroughs from '../Breakthroughs';

type Mirror = {
  source?: string[];
  name: [string, string];
  link: [string, string];
  exit: string;
  available?: () => boolean;
};

export default class Mirrors {
  private readonly entries = new Map<string, Mirror>();

  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public register(id: string, mirror: Mirror): void {
    this.entries.set(id, mirror);
    const { source } = mirror;
    if (!source) return;
    const { tool, dynamic } = this.breakthroughs.core;
    tool.addTo('BeforeLinkZone', { widget: `deadwood-reblooms-mirror-enter '${id}'`, passage: source });
    dynamic.State.add('gate', `deadwood-reblooms-mirror-${id}`, {
      extra: { passage: source },
      cond: () => this.breakthroughs.canProgress && !V.Breakthroughs.deviancy.mirrors[id],
      action: () => {
        V.Breakthroughs.deviancy.mirrors[id] = true;
      }
    });
  }

  private available(id: string, mirror: Mirror): boolean {
    // 测试只开放有固定入口的镜子，不修改高塔设施、神殿身份或凯拉尔的记忆。
    if (mirror.source && Debug.testing('Breakthroughs')) return true;
    return V.Breakthroughs.deviancy.mirrors[id] && (mirror.available?.() ?? true);
  }

  public get canTouch(): boolean {
    return this.breakthroughs.canProgress && V.Breakthroughs.orphan_events.mirror_stage < 4 && V.settings.tentaclesEnabled && !playerChastity() && V.daily.mirrorTentacles !== 1 && !V.nextPassageCheck;
  }

  public open(id: string): boolean {
    const mirror = this.entries.get(id);
    return (
      !!mirror &&
      V.Breakthroughs.traits.deviancy &&
      this.available(id, mirror) &&
      Time.hour === 3 &&
      V.settings.tentaclesEnabled &&
      (V.hallucinations >= 2 || V.daily.mirrorTentacles === 1) &&
      !V.combat &&
      !V.possessed &&
      !V.eventforced &&
      this.breakthroughs.canProgress &&
      !V.nextPassage &&
      !V.nextPassageCheck
    );
  }

  /** 原版在原点放置来时的镜子，其他出口只在穿镜时抽取一次。 */
  public enter(id: string): void {
    const { random } = this.breakthroughs.core.get('DeadwoodReblooms')!;
    const { deviancy } = V.Breakthroughs;
    deviancy.mirror = id;
    deviancy.mirror_locations = {};
    for (const [key, mirror] of this.entries) {
      if (key === id || !this.available(key, mirror)) continue;
      const point = { north: random.int(-4, 4), east: random.int(-4, 4) };
      if (!point.north && !point.east) point.east = 1;
      deviancy.mirror_locations[key] = point;
    }
  }

  public get origin(): string {
    return this.entries.get(V.Breakthroughs.deviancy.mirror)?.exit ?? 'Bedroom';
  }

  /** 同格的镜子全部可用，其余只指向最近的一处。 */
  public get routes() {
    const exits: Mirror[] = [];
    let nearest: Mirror | undefined;
    let distance = Infinity;
    let north = 0;
    let east = 0;
    // 存档会重排对象键。同距时始终按注册顺序选路，随人物日程变化的出口另查一次。
    const { mirror_locations } = V.Breakthroughs.deviancy;
    for (const [id, mirror] of this.entries) {
      const point = mirror_locations[id];
      if (!point || (!mirror.source && !this.available(id, mirror))) continue;
      const dy = point.north - V.tentnorth;
      const dx = point.east - V.tenteast;
      const steps = Math.abs(dy) + Math.abs(dx);
      if (!steps) exits.push(mirror);
      else if (steps < distance) {
        nearest = mirror;
        distance = steps;
        north = Math.sign(dy);
        east = Math.sign(dx);
      }
    }
    const direction = [['south', '', 'north'][north + 1] + ['west', '', 'east'][east + 1], ['西', '', '东'][east + 1] + ['南', '', '北'][north + 1]];
    return { exits, nearest, direction };
  }

  public preInit(): void {
    const { State } = this.breakthroughs.core.dynamic;
    State.add('gate', 'deadwood-reblooms-ominous-mirror', {
      extra: { passage: ['Mirror'] },
      output: 'deadwood-reblooms-ominous-mirror-entry',
      cond: () => this.canTouch && V.Breakthroughs.orphan_events.mirror_day !== Math.floor(Time.days) && this.breakthroughs.core.SugarCube.State.peek(1)?.title === 'Bedroom',
      action: () => {
        V.Breakthroughs.orphan_events.mirror_day = Math.floor(Time.days);
      }
    });
    this.breakthroughs.core.tool.macro.after(
      'tentacleworldend',
      () => {
        V.Breakthroughs.deviancy.mirror = '';
        V.Breakthroughs.deviancy.mirror_locations = {};
      },
      ':storyinit'
    );
    State.add('gate', 'deviancy-mirror-return', {
      extra: { passage: ['Passout Tentacle World 4', 'Tentacle Home Return'] },
      output: 'deadwood-reblooms-mirror-return',
      forceExit: true,
      cond: () => V.tentacleEntrance === 'mirror' && !!V.Breakthroughs.deviancy.mirror && V.Breakthroughs.deviancy.mirror !== 'home'
    });
  }
}
