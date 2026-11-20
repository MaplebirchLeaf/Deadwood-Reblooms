// ./src/modules/Module.ts

abstract class Module {
  public log!: (message: string, level?: string, ...objects: unknown[]) => void;

  protected constructor(
    readonly core: typeof maplebirch,
    private readonly name: string,
    private readonly defaults: object
  ) {}

  public preInit(): void {
    const { isPlainObject } = this.core.host.modLoader.lodash;
    this.core.on(':variable', () => {
      const state = (V[this.name] ??= {});
      this.core.utils.mergefn(state, (_key, value, _depth, current) => current === undefined || (isPlainObject(value) && isPlainObject(current)), clone(this.defaults));
    });
  }
}

export default Module;
