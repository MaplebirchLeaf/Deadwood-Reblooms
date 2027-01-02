import type { Module } from '@scml-dol-maplebirch/types';
import bindState from './DeadwoodReblooms/State';
import yaml from '@/assets/State/DeadwoodReblooms.yaml';
import hint from '@/assets/Hint/Index.twee';
import Payment from './Finance/Banking/Payment';
import Food from './Resolve/Food';
import Inquiry from './StreetLife/Inquiry';
import Registry from './DeadwoodReblooms/Registry';
import Debug from './DeadwoodReblooms/Debug';
import Rent from './DeadwoodReblooms/Rent';
import Guide from './DeadwoodReblooms/Guide';
import cleanSave from './DeadwoodReblooms/CleanSave';

type Random = InstanceType<typeof maplebirch.tool.rand>;

class DeadwoodReblooms implements Module {
  public readonly protected = true;
  public readonly guide: Guide;
  public readonly debug = Debug;
  public readonly rent = Rent;
  public readonly canPay = Payment.canAfford;
  private generator?: Random;
  private resume?: () => void;

  public constructor(private readonly core: typeof maplebirch) {
    this.guide = new Guide(core);
  }

  public get auriga(): boolean {
    return !!V.per_npc.bishop && this.core.npc.memory('per:bishop').has('deadwood-reblooms:auriga');
  }

  public get seed(): number {
    return this.core.tool.rand.seedOf(String(this.core.SugarCube.State.prng.seed));
  }

  public rand(key: string): Random {
    const { rand } = this.core.tool;
    return rand.create({ seed: rand.seedOf(`${this.seed}:${key}`) });
  }

  public get random(): Random {
    const { rand } = V.DeadwoodReblooms;
    if (this.generator?.state !== rand) {
      rand.seed ??= this.seed;
      this.generator = this.core.tool.rand.create(rand);
    }
    return this.generator;
  }

  public earn(feat: string): void {
    const { core } = this;
    if (V.replayScene || V.frozenValues || V.statFreeze || V.feats.currentSave[feat]) return;
    core.SugarCube.Wikifier.wikifyEval(`<<earnFeat "${feat}">>`);
    const date = V.feats.currentSave[feat];
    const saved = core.SugarCube.State.current?.variables.feats as typeof V.feats | undefined;
    if (date && saved?.currentSave) saved.currentSave[feat] = date;
  }

  public link(passage: string): boolean {
    return !!document.querySelector(`#passage-content a[data-passage="${CSS.escape(passage)}"]`);
  }

  public open(): void {
    this.core.tool.overlay.replace('deadwood-reblooms', { title: true });
  }

  public clean(): void {
    const current = this.core.SugarCube.State.current?.variables;
    const active = V;
    cleanSave(active);
    if (current && current !== active) cleanSave(current as typeof V);
    const resume = () => {
      $(document).off(':oncloseoverlay :passageinit', resume);
      this.resume = undefined;
      if (V !== active || V.DeadwoodReblooms) return;
      this.core.var.check();
      this.core.npc.loadInit();
      this.core.char.loadInit();
      void this.core.trigger(':variable', 'backComp');
      if (this.core.SugarCube.Engine.isIdle()) this.core.SugarCube.UIBar.update();
    };
    this.resume = resume;
    $(document).on(':oncloseoverlay :passageinit', resume);
  }

  public preInit(): void {
    const defaults = this.core.yaml.load(yaml) as { state: typeof V.DeadwoodReblooms; options: Record<string, string | boolean> };
    bindState(this.core, 'DeadwoodReblooms', defaults.state);
    this.core.var.options.define(defaults.options);
    this.core.tool.macro.before('overlayReplace', () => {
      if (T.currentOverlay === 'saves') this.resume?.();
    });
    Registry(this.core, this.guide.titles);
    // 共餐与饮品也出现在独立运行的田园、住宅和船舱中。
    this.core.tool.defineS('nourish', (key: string, portions?: number) => this.core.get('Resolve')?.eat(key, portions));
    this.core.tool.addTo('Footer', Food.restore);
    this.core.tool.onInit(() => {
      // 原版审判会按案名读取已经存入 $crime.events 的记录。
      Inquiry.charges();
      setup.maplebirch.hint ??= new this.core.tool.text.Store();
      setup.maplebirch.hint.push(hint);
      setup.maplebirch.content ??= new this.core.tool.text.Store();
    });
    this.core.tool.wrap(
      'rng',
      function (next) {
        if (this.args.at(-1) !== 'deadwood' || (V.debug && typeof V.rngOverride === 'number')) return next();
        const { random } = maplebirch.get('DeadwoodReblooms')!;
        const [first, last] = this.args.slice(0, -1);
        V.rng = last === undefined ? random.int(1, first ?? 100) : random.int(first, last);
      },
      ':storyinit'
    );
  }
}

export default DeadwoodReblooms;
