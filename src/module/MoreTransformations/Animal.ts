type Options = Parameters<typeof maplebirch.char.transformation.add>[2];

/** 饰品同时保留转化进度和形态。个别物种另有自然衰退条件。 */
export default abstract class Animal {
  protected constructor(
    private readonly id: 'horse' | 'whale' | 'raven',
    private readonly message: string,
    private readonly unprotected: () => boolean,
    private readonly options: Options,
    private readonly combat: Options['combat']
  ) {}

  public apply(core: typeof maplebirch): void {
    const { id, options, unprotected } = this;
    core.char.transformation.add(id, 'physical', {
      icon: `${id}.png`,
      update: [5, 10, 15, 20, 25, 30],
      ...options,
      combat: this.combat,
      message: core.yaml.load(this.message) as Options['message'],
      decayConditions: [() => V.maplebirch.transformation[id].build > 0, unprotected, ...(options.decayConditions ?? [])],
      suppressConditions: [unprotected]
    });
  }
}
