import type Breakthroughs from '../Breakthroughs';

type Mirror = {
  source?: string;
  before?: string;
  discover?: string[];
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
    const { source, before = '<<mirror>>', discover = [] } = mirror;
    if (!source) return;
    this.breakthroughs.core.tool.inject({
      locationPassage: {
        [source]: [{ src: before, applybefore: `<<deadwood-reblooms-mirror-enter '${id}'>>\n`, expected: 1 }]
      }
    });
    this.breakthroughs.core.dynamic.State.add('gate', `deadwood-reblooms-mirror-${id}`, {
      extra: { passage: [source, ...discover] },
      action: () => {
        V.Breakthroughs.deviancy.mirrors[id] = true;
      }
    });
  }

  private available(id: string, mirror: Mirror): boolean {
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

  /** 只在穿镜时抽取坐标，回溯和重绘使用同一组出口。 */
  public enter(id: string): void {
    const { random } = this.breakthroughs.core.get('DeadwoodReblooms')!;
    const { deviancy } = V.Breakthroughs;
    deviancy.mirror = id;
    deviancy.mirror_locations = {};
    for (const [key, mirror] of this.entries) {
      if (this.available(key, mirror)) deviancy.mirror_locations[key] = { north: random.int(-4, 4), east: random.int(-4, 4) };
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
    for (const [id, point] of Object.entries(V.Breakthroughs.deviancy.mirror_locations)) {
      const mirror = this.entries.get(id);
      if (!mirror || mirror.available?.() === false) continue;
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
    State.add('gate', 'deviancy-mirror-native-entry', {
      extra: { passage: ['Eerie Mirror Tentacle Plains'] },
      action: () => {
        V.Breakthroughs.deviancy.mirror = '';
        V.Breakthroughs.deviancy.mirror_locations = {};
      }
    });
    for (const [passage, arrival] of [
      ['Passout Tentacle World 4', 'passout'],
      ['Tentacle Home Return', 'return']
    ]) {
      State.add('gate', `deviancy-mirror-${arrival}`, {
        output: `deadwood-reblooms-mirror-return "${arrival}"`,
        forceExit: true,
        extra: { passage: [passage] },
        cond: () => V.tentacleEntrance === 'mirror' && !!V.Breakthroughs.deviancy.mirror
      });
    }
  }
}
