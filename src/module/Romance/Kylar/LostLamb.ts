import Debug from '../../DeadwoodReblooms/Debug';
import routes from '@/assets/Romance/lost-lamb.yaml';
export type LostLambEnding = 'main' | 'stay' | 'verdict';
export type LostLambPart = 'before' | LostLambEnding;
export type LostLambStat = 'doubt' | 'fear' | 'notice';
export type LostLambTalk = 'company' | 'night' | 'space';

export interface LostLambChoice {
  id: string;
  text: readonly [string, string];
  to: string;
  icon?: string;
  mark?: string | readonly string[];
  once?: boolean;
  minutes?: number;
  change?: Partial<Record<LostLambStat, number>>;
  needs?: { stat: LostLambStat; min?: number; max?: number };
  when?: readonly string[];
  unless?: readonly string[];
  // [起点小时, 终点小时)，可跨午夜。
  hours?: readonly [number, number];
  // 先检测，再应用 change。low 表示不超过门槛，结果记作 id-pass / id-fail。
  test?: { stat: LostLambStat; threshold: number; low?: boolean; pass: string; fail: string };
}

export interface LostLambScene {
  part: LostLambPart;
  outside?: boolean;
  weather?: 'lightPrecipitation';
  // [跳过的天数, 小时, 分钟]，只移动梦中的时钟。
  clock?: readonly [number, number, number];
  ending?: LostLambEnding;
  gate?: 'branches';
  note?: readonly [string, string];
  choices: readonly LostLambChoice[];
}

export interface LostLambState {
  active: boolean;
  scene: string;
  marks: string[];
  childhood: string[];
  note: string;
  doubt: number;
  fear: number;
  notice: number;
  ending: LostLambEnding | '';
  endings: LostLambEnding[];
  date: number;
  talk: LostLambTalk | '';
  talk_vow: 'offered' | 'refused' | 'sealed' | 'broken' | '';
  known: { bishop: boolean; gwylan: boolean; auriga: boolean };
  auriga_heard: boolean;
  sydney_talk?: boolean;
  gwylan_talk?: boolean;
  bishop_talk?: boolean;
  sydney_return?: string;
}

/** 模块关闭后仍能恢复梦中存档，与正常醒来共用同一条恢复路径。 */
export function restore(core: typeof maplebirch): void {
  const dream = V.Romance?.kylar?.lost_lamb;
  if (!dream?.active || V.replayScene) return;
  if (core.SugarCube.State.passage === 'Deadwood Reblooms Lost Lamb Memory' && core.get('Romance')?.kylar.lostLamb.active) return;
  const progress = clone(dream);
  // unfreeze 会还原 Romance，因此要从现实存档重新取得状态，再放回演绎进度。
  new core.SugarCube.Wikifier(null, '<<unfreezePlayerStats>><<canvas-model-override "clear">>');
  const kylar = V.Romance?.kylar;
  if (!kylar) return;
  const firstEnding = progress.ending && !kylar.lost_lamb?.endings.includes(progress.ending);
  progress.active = false;
  kylar.lost_lamb = progress;
  T.deadwood_reblooms_lost_lamb_scar = Boolean(firstEnding && progress.ending === 'main');
}

/** 使用原版演绎冻结机制，进度在恢复真实存档后单独保留。 */
export default class LostLamb {
  private readonly scenes: Record<string, LostLambScene>;
  private readonly vows: string[][];
  public constructor(readonly core: typeof maplebirch) {
    const data = core.yaml.load(routes) as { scenes: Record<string, LostLambScene>; vows: string[][] };
    this.scenes = data.scenes;
    this.vows = data.vows;
  }

  private get kylarReady(): boolean {
    return C.npc.Kylar.init === 1 && C.npc.Kylar.state === 'active' && V.combat !== 1 && !V.statFreeze && !V.frozenValues && !V.replayScene;
  }

  public get canAct(): boolean {
    return !V.possessed && !V.nextPassage && !V.nextPassageCheck && !V.eventforced && V.stress < V.stressmax && !isPregnancyEnding();
  }

  private get recallReady(): boolean {
    return V.location === 'kylar_manor' && this.kylarReady && V.kylar.altar.storyStage >= 1 && Memories.Kylar.has('pcSleptAtManor') && this.canAct;
  }

  public get available(): boolean {
    return this.recallReady && (this.core.SugarCube.State.hasPlayed('Manor Kylar Word 2') || Debug.testing('LostLamb'));
  }

  /** 清理完庄园后，原版不再提供打听父母的入口。 */
  public get recallTalkReady(): boolean {
    return this.recallReady && !this.core.SugarCube.State.hasPlayed('Manor Kylar Word 2') && this.core.get('Romance')!.kylar.awake;
  }

  public get active(): boolean {
    return Boolean(V.Romance.kylar.lost_lamb.active && this.scene);
  }

  public get scene() {
    const { scene } = V.Romance.kylar.lost_lamb;
    return Object.hasOwn(this.scenes, scene) ? this.scenes[scene] : undefined;
  }

  public get mainReady(): boolean {
    const { endings } = V.Romance.kylar.lost_lamb;
    return endings.includes('stay') && endings.includes('verdict');
  }

  public get reward(): boolean {
    return this.mainReady && V.Romance.kylar.lost_lamb.endings.includes('main') && !V.Romance.kylar.lost_lamb.active && !V.statFreeze && !V.replayScene;
  }

  public get nightmareStress(): number {
    return this.reward ? 4.5 : 6;
  }

  public get day(): number {
    const start = new DateTime(Time.startDate.year, 9, 1).timeStamp;
    return V.Romance.kylar.lost_lamb.date ? Math.floor((V.Romance.kylar.lost_lamb.date - start) / 86400) + 1 : 0;
  }

  public get kylarHere(): boolean {
    return V.location === 'kylar_manor' && this.kylarReady && !V.Romance.kylar.lost_lamb.active && this.core.get('Romance')?.kylar.atManor === true;
  }

  public get reaction(): 'guarded' | 'close' | 'quiet' {
    return C.npc.Kylar.rage >= 60 ? 'guarded' : C.npc.Kylar.love >= 60 ? 'close' : 'quiet';
  }

  public get talkReady(): boolean {
    return this.reward && !V.Romance.kylar.lost_lamb.talk && this.kylarHere && Time.hour >= 18;
  }

  public get choices() {
    if (!this.active) return [];
    return (this.scene?.choices ?? [])
      .filter(choice => this.allowed(choice))
      .map(choice => {
        // 跳到下一个日子的场景由正文交代，普通行动显示原版格式的耗时。
        const minutes = choice.minutes ?? 10;
        const time = this.scenes[choice.to].clock ? '' : ' ' + window.printTime(minutes, true);
        return { ...choice, text: choice.text.map(text => text + time) as [string, string] };
      });
  }

  /** 原版选项旁的检定与变化预告。返回元素，避免 print 丢失片段中的颜色。 */
  public hint(choice: LostLambChoice): HTMLSpanElement {
    const output = document.createElement('span');
    if (V.settings.blindStatsEnabled) return output;
    const names = {
      doubt: lanSwitch('Doubt', '疑心'),
      fear: lanSwitch('Unease', '不安'),
      notice: lanSwitch('Attention', '注意')
    };
    if (choice.test) {
      const { stat } = choice.test;
      const passed = this.passes(choice.test);
      const name = document.createElement('span');
      name.className = 'orange';
      name.textContent = names[stat];
      output.append(' | ', name);
      if (V.settings.skillCheckStyle !== 'skillname') {
        // skillDifficultyText 只显示结果，不调用会消耗随机数的 skill_difficulty。
        new this.core.SugarCube.Wikifier(output, `: <<skillDifficultyText ${passed ? 100 : 0}>>`);
      }
    }
    for (const stat of ['doubt', 'fear', 'notice'] as const) {
      const delta = this.value(stat, choice.change?.[stat]) - V.Romance.kylar.lost_lamb[stat];
      // 一个标记代表最多 10 点，最多显示三个，已到边界时不预告无效变化。
      const amount = Math.sign(delta) * Math.min(3, Math.ceil(Math.abs(delta) / 10));
      const color = stat === 'doubt' ? 'lblue' : delta > 0 ? 'red' : stat === 'notice' ? 'teal' : 'green';
      output.appendChild(this.core.tool.macro.statChange(names[stat], amount, color));
    }
    return output;
  }

  public get note() {
    return this.scenes[V.Romance.kylar.lost_lamb.note]?.note;
  }

  public get paused(): boolean {
    return !this.active && Boolean(this.scene) && !V.Romance.kylar.lost_lamb.ending;
  }

  public loadInit(): void {
    if (this.active) this.sync();
  }

  public begin(): boolean {
    const dream = V.Romance.kylar.lost_lamb;
    if (!this.available || this.active) return false;
    const resume = this.paused;
    const known = {
      bishop: V.kylar.altar.storyStage >= 3,
      gwylan: Memories.Gwylan.has('kylarParents'),
      auriga: dream.auriga_heard
    };
    // 与绝望轮回共用原版快照。定点设置演绎时间，不触发现实日结和框架时间事件。
    new this.core.SugarCube.Wikifier(null, '<<freezePlayerStats>><<visionPrepMorph>>');
    for (const name of Object.keys(V.maplebirch.transformation)) this.core.char.transformation.setTransform(name, 0);
    if (!resume) {
      const returning = dream.endings.length > 0;
      dream.scene = returning ? 'crossroads' : 'arrival';
      const vows = dream.marks.filter(mark => this.vows.some(group => group.includes(mark)));
      dream.marks = returning ? [...dream.childhood, ...vows] : [];
      dream.note = returning ? 'crossroads' : '';
      dream.doubt = 0;
      dream.fear = 10;
      dream.notice = 0;
      dream.ending = '';
      dream.known = known;
      dream.date = new DateTime(Time.startDate.year, 9, 1, returning ? 18 : 14, returning ? 30 : 0).timeStamp;
    }
    dream.active = true;
    new this.core.SugarCube.Wikifier(null, '<<deadwood-reblooms-lost-lamb-form>>');
    this.sync();
    return true;
  }

  /** 仅当前页面上的合法选择可以推进演绎，重复点击不能重复记入进度。 */
  public choose(id: string): boolean {
    const dream = V.Romance.kylar.lost_lamb;
    if (!this.active) return false;
    const choice = this.scene?.choices.find(item => item.id === id && this.allowed(item));
    if (!choice) return false;
    let targetId = choice.to;
    if (choice.test) {
      const { pass, fail } = choice.test;
      const passed = this.passes(choice.test);
      targetId = passed ? pass : fail;
      dream.marks.pushUnique(`${id}-${passed ? 'pass' : 'fail'}`);
    }
    if (dream.scene === 'crossroads' && !dream.endings.length) dream.childhood = [...dream.marks];
    if (choice.once) dream.marks.pushUnique(id);
    for (const mark of typeof choice.mark === 'string' ? [choice.mark] : (choice.mark ?? [])) {
      const vow = this.vows.find(group => group.includes(mark));
      if (vow) dream.marks = dream.marks.filter(saved => !vow.includes(saved));
      dream.marks.pushUnique(mark);
    }
    for (const stat of ['doubt', 'fear', 'notice'] as const) dream[stat] = this.value(stat, choice.change?.[stat]);
    dream.scene = targetId;
    const scene = this.scenes[targetId];
    if (scene.note) dream.note = targetId;
    const date = new DateTime(dream.date);
    const target = scene.clock ? new DateTime(date.year, date.month, date.day, scene.clock[1], scene.clock[2]).addDays(scene.clock[0]) : date.addMinutes(choice.minutes ?? 10);
    if (target.timeStamp < dream.date) target.addDays(1);
    dream.date = target.timeStamp;
    this.sync();
    if (scene.ending) {
      dream.ending = scene.ending;
      dream.endings.pushUnique(scene.ending);
    }
    return true;
  }

  private passes(test: NonNullable<LostLambChoice['test']>): boolean {
    return test.low ? V.Romance.kylar.lost_lamb[test.stat] <= test.threshold : V.Romance.kylar.lost_lamb[test.stat] >= test.threshold;
  }

  private value(stat: LostLambStat, amount = 0): number {
    return Math.clamp(V.Romance.kylar.lost_lamb[stat] + amount, 0, 100);
  }

  private allowed(choice: LostLambChoice): boolean {
    const dream = V.Romance.kylar.lost_lamb;
    const { marks } = dream;
    if (choice.once && marks.includes(choice.id)) return false;
    if (choice.when?.some(mark => !marks.includes(mark)) || choice.unless?.some(mark => marks.includes(mark))) return false;
    if (choice.needs) {
      const { stat, min = 0, max = 100 } = choice.needs;
      if (dream[stat] < min || dream[stat] > max) return false;
    }
    // 包含起点，不包含终点，允许跨午夜。
    if (choice.hours) {
      const [start, end] = choice.hours;
      const hour = Time.hour + Time.minute / 60;
      if (start <= end ? hour < start || hour >= end : hour < start && hour >= end) return false;
    }
    const targets = choice.test ? [choice.to, choice.test.pass, choice.test.fail] : [choice.to];
    return targets.every(id => Object.hasOwn(this.scenes, id) && (!this.scenes[id].gate || this.mainReady));
  }

  private sync(): void {
    Time.setDate(new DateTime(V.Romance.kylar.lost_lamb.date));
    V.location = 'kylar_manor';
    V.outside = this.scene?.outside ? 1 : 0;
    // 重新生成梦中天气，既不沿用现实雾，也不触发框架的现实时间跳转事件。
    V.weatherObj.keypointsArr = [];
    V.weatherObj.fogKeypoints = [];
    Weather.WeatherGeneration.generate(Time.date);
    Weather.set(this.scene?.weather ?? 'clear', true);
    Weather.FogGeneration.generateFogKeypoints(V.weatherObj.keypointsArr);
    Weather.FogGeneration.setFog(0);
    V.weatherObj.snow = 0;
    Weather.setTemperature(18);
  }
}
