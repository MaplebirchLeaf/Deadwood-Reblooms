type Options = Parameters<typeof maplebirch.char.transformation.add>[2];

/** 原版同类饰品同时阻止自然衰退和其他物种的抑制。 */
export default abstract class Animal {
  public static readonly charms = {
    horse: { head: 'mane ribbon', neck: 'golden carrot pendant' },
    whale: { head: 'pearl shell hair clip' },
    raven: { neck: 'raven feather necklace' }
  };

  protected constructor(
    private readonly id: 'horse' | 'whale' | 'raven',
    private readonly message: string,
    private readonly options: Options
  ) {}

  public static mask(options: CanvasModelOptionsData): string | undefined {
    if (options.worn.over_upper.setup.name === 'kaiju costume') return 'img/clothes/over-upper/kaiju/mask.png';
  }

  protected static headMask(options: CanvasModelOptionsData): string | undefined {
    return Animal.mask(options) ?? (options.hideHeadAcc ? undefined : options.headMask);
  }

  public get enabled(): boolean {
    return V.settings.transformAnimalEnabled && !V.statFreeze && !V.replayScene && !V.frozenValues && !V.possessed;
  }

  public apply(core: typeof maplebirch): void {
    const { id, options } = this;
    const charms = Object.entries(Animal.charms[id]);
    const unprotected = () => charms.every(([slot, name]) => V.worn[slot].name !== name || V.worn[slot].integrity <= 0);
    core.char.transformation.add(id, 'physical', {
      icon: `${id}.png`,
      update: [5, 10, 15, 20, 25, 30],
      ...options,
      message: core.yaml.load(this.message) as Options['message'],
      decayConditions: [() => V.maplebirch.transformation[id].build >= 1, unprotected],
      suppressConditions: [unprotected]
    });
  }
}
