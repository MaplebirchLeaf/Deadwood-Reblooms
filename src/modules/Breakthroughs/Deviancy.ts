import Random from '../DeadwoodReblooms/Random';
import templates from '../StateTemplates';
import type Breakthroughs from '../Breakthroughs';

type MirrorId = 'home' | 'farm' | 'tower' | 'temple' | 'sirris' | 'kylar';
type MirrorDiscovery = Record<MirrorId, boolean> & { property: Record<string, boolean> };

class Deviancy {
  public constructor(private readonly breakthroughs: Breakthroughs) {}

  private get mirrors(): MirrorDiscovery {
    const defaults = templates.Breakthroughs.deviancy.mirrors;
    const mirrors = (V.Breakthroughs.deviancy.mirrors ??= clone(defaults));
    if (typeof mirrors.property !== 'object' || mirrors.property === null) mirrors.property = clone(defaults.property);
    return mirrors;
  }

  public discover(mirror: MirrorId | 'property', propertyId?: string): void {
    if (mirror === 'property') {
      if (propertyId) this.mirrors.property[propertyId] = true;
    } else this.mirrors[mirror] = true;
  }

  public discovered(mirror: MirrorId | 'property', propertyId?: string): boolean {
    return (
      V.Breakthroughs.traits.deviancy &&
      (mirror === 'property' ? Boolean(propertyId && this.mirrors.property[propertyId] && this.breakthroughs.core.get('Finance')?.realEstate.canVisit(propertyId)) : this.mirrors[mirror] === true)
    );
  }

  public enter(): void {
    // 在点击入口时重排出口，而不是在入口 Passage 渲染时重排，以免读档后坐标移动。
    const locations: typeof V.Breakthroughs.deviancy.mirror_locations = {};
    V.Breakthroughs.deviancy.mirror_locations = locations;
    const randomLocation = () => ({ north: Math.floor(Random.current.unit() * 9) - 4, east: Math.floor(Random.current.unit() * 9) - 4 });
    for (const mirror of ['home', 'farm', 'tower', 'temple', 'sirris', 'kylar']) locations[mirror] = randomLocation();
    for (const property of this.breakthroughs.core.get('Finance')?.realEstate.properties ?? []) locations[`property:${property.id}`] = randomLocation();
  }

  public get mirrorOpen(): boolean {
    return V.Breakthroughs.traits.deviancy && Time.hour === 3 && V.settings.tentaclesEnabled && (V.hallucinations >= 2 || V.daily?.mirrorTentacles === 1);
  }

  public get requirements(): boolean[] {
    return [V.deviancy >= this.breakthroughs.normalCeiling('deviancy'), V.feats?.currentSave?.Wildsong != null];
  }

  public get unlock(): boolean {
    return !V.Breakthroughs.lock.deviancy && this.requirements.every(Boolean);
  }

  public get max(): boolean {
    return V.Breakthroughs.lock.deviancy && V.deviancy >= this.breakthroughs.ceiling('deviancy');
  }

  public preInit(): void {
    const mirrors: Record<string, 'home' | 'farm' | 'tower' | 'temple'> = {
      Mirror: 'home',
      'Eerie Mirror': 'home',
      'Farm Mirror': 'farm',
      'Bird Tower Mirror': 'tower',
      'Temple Mirror': 'temple'
    };

    this.breakthroughs.core.dynamic.regStateEvent('gate', 'deviancy-unlock', {
      output: 'deadwood-reblooms-unlock "deviancy"',
      cond: () => V.Breakthroughs != null && this.unlock
    });

    // 到达镜面页就记录发现，无文本输出、不截断页面，也不依赖各页 effects 的写法。
    this.breakthroughs.core.dynamic.regStateEvent('gate', 'deviancy-mirror-discovery', {
      forceExit: false,
      extra: { passage: Object.keys(mirrors) },
      cond: () => V.Breakthroughs != null,
      action: () => this.discover(mirrors[this.breakthroughs.core.host.sugarcube.passage.title])
    });

    // 原版镜子入口没有模组来源，清除其他离开方式留下的记录。
    this.breakthroughs.core.dynamic.regStateEvent('gate', 'deviancy-mirror-native-entry', {
      extra: { passage: ['Eerie Mirror Tentacle Plains'] },
      cond: () => V.Breakthroughs != null,
      action: () => {
        V.Breakthroughs.deviancy.mirror = '';
        V.Breakthroughs.deviancy.mirror_property = null;
      }
    });

    for (const [passage, arrival] of [
      ['Passout Tentacle World 4', 'passout'],
      ['Tentacle Home Return', 'return']
    ] as const) {
      this.breakthroughs.core.dynamic.regStateEvent('gate', `deviancy-mirror-${arrival}`, {
        output: `deadwood-reblooms-deviancy-mirror-return "${arrival}"`,
        forceExit: true,
        extra: { passage: [passage] },
        cond: () => V.tentacleEntrance === 'mirror' && Boolean(V.Breakthroughs?.deviancy.mirror)
      });
    }
  }
}

export default Deviancy;
