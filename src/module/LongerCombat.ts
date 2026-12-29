import type { Module } from '@scml-dol-maplebirch/types';
import yaml from '@/assets/State/LongerCombat.yaml';
import convertEncounter from '@/migrations/LongerCombat';
import Dialogue from './LongerCombat/Dialogue';
import Fluids from './LongerCombat/Fluids';

type Encounter = { source: string; beast: boolean; short: boolean };

export default class LongerCombat implements Module {
  private readonly dialogue: Dialogue;
  private continuation?: { moment: typeof maplebirch.SugarCube.State.current; variables: typeof V; nodes: ChildNode[] };

  public constructor(private readonly core: typeof maplebirch) {
    this.dialogue = new Dialogue(core);
  }

  private get encounter(): Encounter | undefined {
    const train = V.combatTrain;
    if (V.combat !== 1 || V.possessed || V.nextPassage || V.nextPassageCheck || V.stalk || V.finish === 1 || (V.alarm === 1 && V.rescue >= 1) || train?.length > 0 || train?.total_length > 0) return;

    const { Story, State } = this.core.SugarCube;
    const title = this.core.passage.title;
    const atFinish = title.endsWith(' Finish');
    const source = atFinish ? State.peek(1)?.title : title;
    const finish = atFinish ? title : `${title} Finish`;
    if (!source || !Story.has(source) || !Story.has(finish)) return;
    const turn = Story.get(source).text;
    if (!turn.includes('<<actionsman>>') || (atFinish && !turn.includes(finish))) return;
    const beast = V.enemytype === 'beast';
    const macro = beast ? 'beastejaculation' : 'ejaculation';
    const text = Story.get(finish).text;
    if (text.includes(`<<${macro}>>`)) return { source, beast, short: false };
    if (text.includes(`<<${macro} "short">>`) || text.includes(`<<${macro} 'short'>>`)) return { source, beast, short: true };
  }

  private get continuing(): boolean {
    return this.continuation?.moment === this.core.SugarCube.State.current && this.continuation?.variables === V;
  }

  private reset(): void {
    delete V.DeadwoodReblooms.encounter_rounds;
    delete T.encounterEnd;
    this.dialogue.lastLines.clear();
    this.continuation = undefined;
  }

  private get shouldEnd(): boolean {
    const options = V.options.maplebirch.LongerCombat;
    if (options.unlimited) return false;
    return (T.encounterEnd ??= (V.DeadwoodReblooms.encounter_rounds ?? 0) + 1 >= options.max || this.core.get('DeadwoodReblooms')!.random.percent() > options.again);
  }

  private beastClimax(write: (text: string) => void, short: boolean): void {
    const { active_enemy, enemyhealth, enemyanger, enemytrust } = V;
    write(short ? '<<beastejaculation "short">>' : '<<beastejaculation>>');
    Object.assign(V, { active_enemy, enemyhealth, enemyanger, enemytrust });
  }

  private render(): DocumentFragment {
    const fragment = document.createDocumentFragment();
    const write = (text: string) => fragment.append(this.core.SugarCube.Wikifier.wikifyEval(text));
    const encounter = this.encounter;
    if (!encounter || V.enemyhealth <= 0) return fragment;

    if (this.continuing && this.continuation) {
      fragment.append(...this.continuation.nodes);
    } else {
      if (!this.core.combat.climax) return fragment;
      if (this.shouldEnd) {
        T.combatend = true;
        this.reset();
        return fragment;
      }

      if (encounter.beast) this.beastClimax(write, encounter.short);
      else this.dialogue.render(write, encounter.short);

      V.DeadwoodReblooms.encounter_rounds = (V.DeadwoodReblooms.encounter_rounds ?? 0) + 1;
      delete T.encounterEnd;
      V.enemyarousal = Math.floor(V.enemyarousalmax * (0.15 + this.core.get('DeadwoodReblooms')!.random.unit() * 0.1));
      if (encounter.beast) V[`enemyarousal${V.active_enemy + 1}`] = V.enemyarousal;
      T.combatend = false;
      this.continuation = { moment: this.core.SugarCube.State.current, variables: V, nodes: Array.from(fragment.childNodes) };
    }

    write(`<br><br><<lanLink 'deadwood-reblooms:LongerCombat:continue' ${JSON.stringify(encounter.source)} 'capitalize'>><</lanLink>>`);
    return fragment;
  }

  public preInit(): void {
    const { tool, dynamic } = this.core;
    this.core.var.options.define('LongerCombat', this.core.yaml.load(yaml));
    this.core.on(':variable', source => {
      if (source === 'backComp') convertEncounter();
      this.dialogue.lastLines.clear();
      this.continuation = undefined;
    });
    tool.defineS('deadwood-reblooms-longer-combat', () => this.render());
    dynamic.State.add('gate', 'LongerCombat', {
      output: 'deadwood-reblooms-longer-combat',
      priority: 100,
      extra: { match: / Finish$/ },
      cond: () => V.enemyhealth > 0 && (this.core.combat.climax || this.continuing) && !!this.encounter,
      forceExit: () => this.continuing || !this.shouldEnd
    });

    const turnSeconds = () => (!this.core.passage.title.endsWith(' Finish') && this.encounter ? V.options.maplebirch.LongerCombat.seconds : 10);
    tool.macro.before('pass', function () {
      if (this.args[0] === 10 && this.args[1] === 'seconds' && this.contextHas(context => context.name === 'effects')) this.args[0] = turnSeconds();
    });
    for (const name of ['combatinit', 'endcombat', 'endevent']) tool.macro.after(name, () => this.reset());

    const fluids = new Fluids(this.core);
    tool.wrap('orgasm', next => fluids.orgasm(next));
    tool.wrap('ejaculation', function (next) {
      fluids.ejaculation(next, this.output);
    });
  }
}
