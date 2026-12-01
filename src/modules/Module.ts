abstract class Module {
  private static fields?: ReturnType<typeof maplebirch.tool.migration.create>['utils'];
  public log!: (message: string, level?: string, ...objects: unknown[]) => void;

  protected constructor(
    readonly core: typeof maplebirch,
    private readonly key: string,
    private readonly defaults: Record<string, any>
  ) {}

  protected get fields() {
    return (Module.fields ??= this.core.tool.migration.create().utils);
  }

  public static restore(core: typeof maplebirch, migrate: (variables: Record<string, any>) => boolean): void {
    const modules = Object.keys(core.services.modules.dependencyGraph)
      .map(name => core.get(name))
      .filter(module => module instanceof Module);
    const restore = (variables: Record<string, any>) => {
      const migrated = migrate(variables);
      if (!migrated && variables.saveId == null) return;
      // 回退不再触发 :variable。旧节点补齐缺项，新启用的模块只在缺根时初始化。
      for (const module of modules) if (migrated || variables[module.key] == null) module.fill(variables);
    };
    core.on(':onLoad', save => {
      for (const moment of save.saveObj.state.history) restore(moment.variables);
    });
    core.once(':sugarcube', () => {
      // 刷新恢复会话没有读档事件，活动变量也是历史节点的独立副本。
      $(document).one(':historyupdate.deadwood-reblooms-restore', () => {
        for (const moment of core.SugarCube.State.history) restore(moment.variables);
        restore(V);
      });
    });
  }

  public preInit(): void {
    this.core.on(':variable', () => this.fill());
  }

  protected fill(variables: Record<string, any> = V): void {
    const state = (variables[this.key] ??= {});
    this.fields.fill(state, this.defaults);
  }
}

export default Module;
