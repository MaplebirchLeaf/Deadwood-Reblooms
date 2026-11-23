class Whitney {
  public constructor(readonly core: typeof maplebirch) {}

  public preInit(): void {
    this.core.npc.Pregnancy.add('Whitney', { canBePregnant: true });
  }
}

export default Whitney;
