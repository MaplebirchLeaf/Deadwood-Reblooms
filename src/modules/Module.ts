import templates from './StateTemplates';

abstract class Module {
  public log!: (message: string, level?: string, ...objects: unknown[]) => void;

  protected constructor(
    readonly core: typeof maplebirch,
    private readonly key: keyof typeof templates
  ) {}

  public static restore(core: typeof maplebirch, migrate: (variables: Record<string, any>, moment?: { title: string }) => boolean): void {
    const modules = Object.keys(templates)
      .map(name => core.get(name))
      .filter(module => module instanceof Module);
    const restore = (variables: Record<string, any>, moment?: { title: string }) => {
      const migrated = migrate(variables, moment);
      if (!migrated && variables.saveId == null) return;
      for (const module of modules) module.fill(variables);
    };
    core.on(':onLoad', save => {
      for (const moment of save.saveObj.state.history) restore(moment.variables, moment);
    });
    core.on(':passagestart', passage => {
      if (passage.title !== 'Start2') return;
      for (const module of modules) if (V[module.key] == null) module.fill(V);
    });
    core.once(':sugarcube', () => {
      $(document).one(':historyupdate.deadwood-reblooms-restore', () => {
        for (const moment of core.SugarCube.State.history) restore(moment.variables, moment);
        restore(V, core.SugarCube.State.active);
      });
    });
  }

  public preInit(): void {
    this.core.on(':variable', () => this.fill(V));
  }

  protected fill(variables: Record<string, any>): void {
    const state = variables[this.key];
    const defaults = templates[this.key];
    if (this.core.host.modLoader.lodash.isPlainObject(state)) this.core.utils.fill(state, defaults);
    else variables[this.key] = this.core.utils.clone(defaults);
  }
}

export default Module;
