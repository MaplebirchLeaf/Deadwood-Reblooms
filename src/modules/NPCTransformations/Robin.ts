type Place = 'garden' | 'song' | 'room';
type Scene = 'garden' | 'feather' | 'changes' | 'face' | 'wings' | 'duet';

const room = "Robin's Room Entrance";
const garden = 'Robin Bird Visit';
const song = 'Robin Bird Visit Sing';

const levels = [5, 10, 15, 20, 25, 30] as const;
const parts = { bird_eyes: 2, bird_malar: 2, bird_plumage: 4, bird_tail: 4, bird_wings: 6 } as const;
const flightLessons = 3;

export default class Robin {
  public constructor(private readonly core: typeof maplebirch) {}

  public preInit(): void {
    const { core } = this;
    core.npc.Transformation.add('Robin', 'bird', {
      levels,
      type: 'bird',
      parts: Object.fromEntries(Object.entries(parts).map(([part, level]) => [part, { level }])),
      sidebar(nnpc) {
        if (core.get('NPCSidebarPortrait') && V.settings.transformAnimalEnabled) return;
        for (const part of Object.keys(parts) as (keyof typeof parts)[]) nnpc[`${part}_type`] = 'disabled';
      }
    });

    core.char.transformation.hooks.update.add('deadwood-reblooms-robin-bird', stage => {
      // 原版长时间休息也会逐日调用转化更新，此时能读取每一天的罗宾状态。
      if (stage === 'after') this.advance();
    });
  }

  private get bird() {
    return V.maplebirch?.npc?.robin?.transformation?.bird;
  }

  public get level(): number {
    return this.core.npc.Transformation.level('Robin', 'bird');
  }

  public get seen(): number {
    return this.bird?.seen ?? 0;
  }

  public get flights(): number {
    return this.bird?.flights ?? 0;
  }

  public get canFly(): boolean {
    return this.flights >= flightLessons;
  }

  private get wingsSeen(): boolean {
    return this.level >= 6 && this.seen >= 6;
  }

  private get day(): number {
    return Math.floor(Time.date.timeStamp / TimeConstants.secondsPerDay);
  }

  private get enabled(): boolean {
    return !!this.core.get('NPCTransformations') && V.settings.transformAnimalEnabled;
  }

  private get live(): boolean {
    return !V.statFreeze && !V.frozenValues && !V.replayScene;
  }

  private get well(): boolean {
    const robin = C.npc.Robin;
    return robin?.init === 1 && robin.state === 'active' && robin.trauma < 40 && !V.robinmissing && !V.robin?.timer?.hurt && V.Romance?.robin?.asylum?.status !== 'admitted';
  }

  private get available(): boolean {
    return (
      this.enabled &&
      (V.robinromance === 1 || C.npc.Robin.love >= 50) &&
      this.well &&
      this.live &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      (this.bird?.visit_day ?? -1) < this.day
    );
  }

  private get inRoom(): boolean {
    return this.core.passage.title === room && T.uniqueoptions === false && window.getRobinLocation() === 'orphanage';
  }

  private advance(): void {
    const bird = this.bird;
    if (!this.core.get('NPCTransformations') || !this.live || !bird) return;
    if (!V.settings.transformAnimalEnabled) {
      if (bird.build > 0) {
        this.core.npc.Transformation.build('Robin', 'bird', -1);
        if (typeof bird.seen === 'number' && this.level < bird.seen) bird.seen = this.level;
      }
      return;
    }
    if (bird.seen == null || bird.build >= levels[5] || !this.well) return;
    this.core.npc.Transformation.build('Robin', 'bird', 1);
  }

  public get player(): 'bird' | 'raven' | undefined {
    if (V.harpy > 0) return 'bird';
    if (this.core.get('MoreTransformations') && (V.maplebirch?.transformation?.raven?.level ?? 0) > 0) return 'raven';
  }

  public get feather(): boolean {
    return (V.bird?.materials?.feathers ?? 0) > 0;
  }

  public get wings(): boolean {
    const visible = (type: 'bird' | 'raven') => {
      const style = V.transformationParts?.[type]?.wings;
      return typeof style === 'string' && window.isPartEnabled(style);
    };
    return (V.harpy >= 6 && visible('bird')) || (!!this.core.get('MoreTransformations') && (V.maplebirch?.transformation?.raven?.level ?? 0) >= 6 && visible('raven'));
  }

  private get songReady(): boolean {
    return this.seen >= 3 && this.seen === this.level && !V.daily.no_sing && !V.worn.face.type.includes('gag');
  }

  private useDay(ready: boolean) {
    const bird = this.bird;
    if (!ready || !bird) return;
    bird.visit_day = this.day;
    return bird;
  }

  public offer(place: Place): Scene | undefined {
    if (!this.available) return;
    const title = this.core.passage.title;
    if (place === 'room') {
      if (!this.inRoom) return;
    } else if (place === 'garden') {
      if (title !== garden || V.phase !== 1 || V.skulduggerysuccess !== 1) return;
    } else if (title !== song || V.harpy < 6) return;

    if (this.bird?.seen == null) {
      if (place !== 'room') return 'garden';
      if (this.player || this.feather) return 'feather';
      return;
    }
    if (place !== 'room') return;

    const level = this.level;
    if (level > this.seen) {
      if (level === 6) return 'wings';
      return level === 2 ? 'face' : 'changes';
    }
    if (V.harpy < 6 && this.songReady) return 'duet';
  }

  public visit(place: Place, scene: Scene): boolean {
    if (this.offer(place) !== scene) return false;
    const tf = this.core.npc.Transformation;
    const bird = tf.get('Robin', 'bird') as ReturnType<typeof tf.get> & { visit_day?: number; seen?: number };
    bird.visit_day = this.day;
    bird.seen = bird.level;
    return true;
  }

  public sing(): boolean {
    return !!this.useDay(this.available && this.inRoom && this.songReady);
  }

  public get canPreen(): boolean {
    return this.available && this.inRoom && this.wingsSeen && this.wings && C.npc.Robin.trauma <= 20 && !window.pcAreArmsBound('any');
  }

  public preen(): boolean {
    return !!this.useDay(this.canPreen);
  }

  public get canPractice(): boolean {
    return this.available && this.inRoom && this.wingsSeen && !V.exposed && Time.dayState !== 'night' && Weather.precipitation === 'none';
  }

  public practice(): boolean {
    const bird = this.useDay(this.canPractice);
    if (!bird) return false;
    bird.flights = Math.min(this.flights + 1, flightLessons);
    return true;
  }
}
