abstract class Module {
  public log!: (message: string, level?: string, ...objects: unknown[]) => void;

  protected constructor(
    readonly core: typeof maplebirch,
    private readonly key: string,
    private readonly defaults: object
  ) {}

  public preInit(): void {
    const { core } = this;
    const { isPlainObject } = core.host.modLoader.lodash;
    core.on(':variable', () => {
      const state = (V[this.key] ??= {});
      // 只递归补齐普通对象的缺项，保留存档里的数组和显式空值。
      core.utils.mergefn(state, (_key, value, _depth, saved) => saved === undefined || (isPlainObject(value) && isPlainObject(saved)), clone(this.defaults));
    });
  }
}

export default Module;
