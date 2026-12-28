type Line = [string, string];
type Scenes = Record<string, Line | Record<string, Line> | number>;

// 组合按原版英文名排序。没有双人专属反应时只让一人接话。
export default class Reactions {
  private readonly entries: Record<string, Scenes>;
  public readonly names: string[];

  public constructor(source: string) {
    this.entries = maplebirch.yaml.load(source) as Record<string, Scenes>;
    this.names = Object.keys(this.entries).filter(name => name !== 'default' && !name.includes('+'));
  }

  public line(party: string[], scene: string, ...variants: string[]): string {
    const names = party.length > 1 ? [...party].sort() : party;
    const group = names.length > 1 ? [names.join('+'), ...names] : names;
    for (const key of [...group, 'default']) {
      const actor = this.entries[key];
      const entry = actor?.[scene];
      if (!entry || typeof entry === 'number') continue;
      if (Array.isArray(entry)) return lanSwitch(...entry);
      const close = actor.close_at;
      const text = variants.map(id => entry[id]).find(Boolean) ?? (typeof close === 'number' && C.npc[key].love >= close ? entry.close : undefined) ?? entry.default;
      if (text) return lanSwitch(...text);
    }
    return '';
  }
}
