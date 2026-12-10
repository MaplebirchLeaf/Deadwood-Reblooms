export default class Random {
  private static readonly maximum = 0xffffffff;
  private saved?: ReturnType<typeof maplebirch.tool.rand.create>;
  private effects?: ReturnType<typeof maplebirch.tool.rand.create>;

  public static get current(): Random {
    return maplebirch.get('DeadwoodReblooms')!.random;
  }

  public constructor(private readonly core: typeof maplebirch) {}

  public get source(): ReturnType<typeof maplebirch.tool.rand.create> {
    // SugarCube 会恢复当前历史节点的 V，发生器只跟随当前节点的随机状态。
    const state = V.DeadwoodReblooms.rand;
    if (this.saved && this.saved.state === state) return this.saved;
    state.seed ??= Random.hash(String(this.core.SugarCube.State.prng.seed));
    return (this.saved = this.core.tool.rand.create(state));
  }

  public static hash(seed: string): number {
    let hash = 2166136261;
    for (const char of seed) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    return hash >>> 0;
  }

  public roll(min: number, max?: number): number {
    const first = Math.floor(max === undefined ? 0 : min);
    const last = Math.floor(max ?? min);
    if (first === 1 && last === 100) return this.source.percent();
    return Math.min(first, last) + this.source.int(Math.abs(last - first));
  }

  public unit(): number {
    return this.source.int(Random.maximum) / (Random.maximum + 1);
  }

  /** 画面的随机变化不推进存档里的玩法序列。 */
  public visual(seed?: number): number {
    const source = seed === undefined ? (this.effects ??= this.core.tool.rand.create()) : this.core.tool.rand.create({ seed });
    return source.int(Random.maximum) / (Random.maximum + 1);
  }

  public pick<T>(items: readonly T[]): T | undefined {
    return items.length ? items[this.roll(items.length - 1)] : undefined;
  }

  public pluck<T>(items: T[]): T | undefined {
    return items.length ? items.splice(this.roll(items.length - 1), 1)[0] : undefined;
  }

  public shuffle<T>(items: T[]): T[] {
    for (let index = items.length - 1; index > 0; index--) {
      const other = this.roll(index);
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  }
}
