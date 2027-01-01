interface Snapshot {
  combat: boolean;
  attack: number;
  hit: number;
  bound: number;
  worn: string;
  integrity: Record<string, { id: string; value: number }>;
  ammo: Record<string, number>;
  orgasm: number;
  ejaculation: number;
  knot: number;
  arousal: number;
  penis: string;
  vagina: string;
  anus: string;
  mouth: string;
  wet: { penis: number; vagina: number; anus: number };
}

const number = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);

const kissing = (state: string) => state === 'kiss' || state === 'kissimminent';
const contact = (state: string) => ['penetrated', 'doublepenetrated', 'tentacledeep', 'otheranus', 'othervagina', 'otherpenis'].includes(state);

export function intimateContact(): boolean {
  return kissing(V.mouthstate) || V.mouthstate === 'penetrated' || contact(V.penisstate) || contact(V.vaginastate) || contact(V.anusstate);
}

/** 只比较真实动作前后的轻量状态，不给 passage、刷新或存档添加音效标记。 */
export default class Effects {
  private readonly cues = new Set<string>();
  private installed = false;
  private seen = new WeakSet<object>();
  private previous: Snapshot | null = null;
  private pending: Snapshot | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private rendering = false;
  private suppress = true;

  public constructor(
    private readonly core: typeof maplebirch,
    private readonly enabled: () => boolean,
    private readonly play: (events: ReadonlySet<string>) => void
  ) {}

  public reset(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    this.cues.clear();
    this.seen = new WeakSet();
    this.previous = this.pending = null;
    this.rendering = false;
    this.suppress = true;
  }

  private snapshot(): Snapshot | null {
    if (typeof V === 'undefined' || !V.worn || !Number.isFinite(V.timeStamp)) return null;
    const clothes = Object.entries(V.worn ?? {}) as Array<[string, Record<string, any>]>;
    return {
      combat: V.combat === 1,
      attack: number(V.attackstat),
      hit: number(V.hitstat),
      bound: [V.leftarm, V.rightarm, V.leftleg, V.rightleg, V.head].filter(part => ['bound', 'grappled', 'swarmgrappled'].includes(part)).length,
      worn: clothes.map(([slot, item]) => [slot, item.index, item.name, item.colour, item.accessory_colour, item.pattern].join(':')).join('|'),
      integrity: Object.fromEntries(clothes.map(([slot, item]) => [slot, { id: [item.index, item.name].join(':'), value: number(item.integrity) }])),
      ammo: { ...V.StreetLife?.ammo },
      orgasm: number(V.orgasmcount),
      ejaculation: number(V.ejacstat),
      knot: number(V.knot_stat),
      arousal: number(V.arousal),
      penis: String(V.penisstate ?? 'none'),
      vagina: String(V.vaginastate ?? 'none'),
      anus: String(V.anusstate ?? 'none'),
      mouth: String(V.mouthstate ?? 'none'),
      wet: { penis: number(V.penisWetness), vagina: number(V.vaginaWetness), anus: number(V.anusWetness) }
    };
  }

  private flush(): void {
    if (this.rendering) return;
    try {
      this.resolve();
    } finally {
      this.cues.clear();
    }
  }

  private resolve(): void {
    if (!this.enabled()) {
      this.previous = this.pending = null;
      return;
    }
    const after = this.snapshot();
    if (!after) {
      this.previous = this.pending = null;
      this.suppress = true;
      return;
    }
    const before = this.pending;
    this.pending = null;
    this.previous = after;
    if (this.suppress || !before || V.replayScene || V.statFreeze) {
      this.suppress = false;
      return;
    }

    let action: string | undefined;
    const combat = before.combat || after.combat;
    const ammo = ['shotgun', 'rifle', 'handgun'].find(kind => Number.isFinite(after.ammo[kind]) && after.ammo[kind] < number(before.ammo[kind]));
    const damage = Object.entries(after.integrity).some(([slot, item]) => item.id === before.integrity[slot]?.id && item.value < before.integrity[slot].value);
    if (combat) {
      if (after.knot > before.knot) this.cues.add('sex-knot');
      if (after.ejaculation > before.ejaculation) this.cues.add('sex-climax');
    }
    if (after.combat && after.orgasm > before.orgasm) this.cues.add('voice-climax');
    if (after.combat && kissing(after.mouth) && !kissing(before.mouth)) this.cues.add('kiss');
    if (ammo && combat) action = `gun-${ammo}`;
    else if (combat && after.attack > before.attack) action = 'impact';
    else if (combat && after.hit > before.hit) action = 'impact';
    else if (combat && after.bound > before.bound) action = 'bind';
    else if (combat && damage) action = 'cloth-damage';
    else if (after.worn !== before.worn) action = combat ? 'cloth' : 'equip';
    if (action) this.cues.add(action);
    const motion = this.motion(before, after);
    if (motion) this.cues.add(motion);
    if (this.cues.size) this.play(this.cues);
  }

  private motion(before: Snapshot, after: Snapshot): string | undefined {
    if (!after.combat) return undefined;
    const entering = (state: string) => state.endsWith('entrance') || state.endsWith('imminent');
    const slots = ['penis', 'vagina', 'anus'] as const;
    if (slots.some(slot => entering(after[slot]) && !entering(before[slot]))) return 'sex-enter';
    if (after.mouth === 'penetrated' && before.mouth !== 'penetrated') return 'sex-oral';
    // 同页展开菜单也会收到点击。只在状态变化或快感增长时播放，沿用原版战斗的湿度分界。
    const moving = slots.filter(slot => contact(after[slot]) && (before[slot] !== after[slot] || after.arousal > before.arousal));
    if (moving.length) return moving.some(slot => after.wet[slot] >= 45) ? 'sex-wet' : 'sex-dry';
    return undefined;
  }

  public install(): void {
    if (this.installed) return;
    this.installed = true;
    // 原版会在同一回合内清掉临时标记。只记录动作，交给配置选出一次播放。
    const { macro } = this.core.tool;
    const cue = (event: string) => {
      if (this.pending) this.cues.add(event);
    };
    macro.after('takeKissVirginity', () => cue('kiss'), ':storyinit');
    macro.after('creampie', () => cue('sex-cum-in'), ':storyinit');
    macro.after(
      'oxygen',
      function () {
        if (this.args[0] === -150 && V.combat === 1 && V.mouthuse === 'penis' && V.mouthstate === 'penetrated') cue('sex-gag');
      },
      ':storyinit'
    );
    this.core.on(':onLoad', () => this.reset(), 'DynamicMusic effects load');
    this.core.on(':passagestart', () => {
      if (!this.enabled()) return;
      const state = this.core.SugarCube.State;
      if (!this.previous && this.suppress) for (const past of state.history) this.seen.add(past);
      const moment = state.current;
      const repeated = !moment || this.seen.has(moment);
      if (moment) this.seen.add(moment);
      this.rendering = true;
      if (repeated) {
        this.suppress = true;
        this.pending = null;
      } else this.pending ??= this.previous;
    });
    this.core.on(':passageend', () => {
      this.rendering = false;
      this.flush();
    });
    const capture = (event: MouseEvent) => {
      if (event.button !== 0 || !this.enabled() || !(event.target instanceof Element) || !event.target.closest('a.link-internal, button')) return;
      const before = this.snapshot();
      if (!before) return;
      if (!this.previous) this.suppress = false;
      this.pending ??= before;
      if (this.timer === null) {
        const started = Date.now();
        this.timer = setTimeout(() => {
          this.timer = null;
          if (Date.now() - started > 1500 || document.visibilityState === 'hidden') this.suppress = true;
          this.flush();
        }, 0);
      }
    };
    this.core.on(':passagerender', (_passage, content) => content.addEventListener('click', capture, true), 'DynamicMusic actions');
  }
}
