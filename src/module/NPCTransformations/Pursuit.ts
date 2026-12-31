import Sydney from './Sydney';
import Reactions from '../DeadwoodReblooms/Reactions';
import dialogue from '@/assets/NPCTransformations/pursuit.yaml';

const trail = 'deadwood-reblooms:kin-pursuit';
const pursuit = 'Deadwood Reblooms Vampire Pursuit';

export default class Pursuit {
  private readonly lines = new Reactions(dialogue);

  public apply(core: typeof maplebirch): void {
    // 原版在罗宾开口时就清掉重逢标记，这一页仍留给原版。
    core.tool.macro.before('robinroom', () => {
      if (V.robin.reunion.whichToPlay) T.robinReunion = true;
    });
    core.tool.addTo('BeforeLinkZone', { passage: ["Robin's Lemonade", 'Robin Chocolate'], widget: "deadwood-reblooms-kin-reunion 'Robin'" });
    for (const [macro, name, sites] of [
      ['robinoptions', 'Robin', ["Robin's Room Entrance", 'Robin Options']],
      ['kylarOptions', 'Kylar', ['Manor Kylar', 'Kylar Park']]
    ] as const) {
      core.tool.macro.before(macro, function () {
        if (!sites.some(site => site === V.passage)) return;
        new core.SugarCube.Wikifier(this.output, `<<deadwood-reblooms-kin-reunion '${name}'>>`);
        if (T.kinReunion && name === 'Kylar') this.args[0] = 'notext';
      });
    }
    core.combat.actions.reg({
      id: 'kin-cover',
      actionType: ['rightaction', 'leftaction'],
      cond: ({ actionType }) => V.passage === pursuit && V.turnCount === 3 && this.hand === actionType && !!this.companion,
      display: () => {
        const name = this.companion!;
        return lanSwitch('Pull ' + name + ' down', '拉' + core.auto(name) + '趴下');
      },
      value: () => 'deadwoodKinCover',
      color: 'def',
      order: 1,
      effect: ({ actionType }) => `<<set $${actionType}default to 'rest'>>` + (V.passage === pursuit && this.hand === actionType ? '<<set _kinCover to true>>' : '')
    });
  }

  private get hand() {
    if (V.orgasmdown > 0 || V.dissociation >= 2 || V.trance > 0 || V.panicparalysis > 0 || V.panicviolence > 0 || (V.pain >= 100 && V.willpowerpain === 0)) return;
    if (V.rightarm === 0) return 'rightaction';
    if (V.leftarm === 0) return 'leftaction';
  }

  public get companion(): string | undefined {
    const member = maplebirch.combat.companions.members.find(m => m.source === 'named' && m.widget === 'deadwood-reblooms-vampire-support');
    if (member && maplebirch.npc.Transformation.level(member.key, 'vampire') === 2) return member.key;
  }

  public line(name: string, scene: string): string {
    const variants: string[] = [];
    if (scene === 'ambush') {
      const previous = maplebirch.npc
        .memory(name)
        .history(trail)
        .filter(event => event.data !== 'met')
        .at(-1)?.data;
      if (previous === 'apart') variants.push('again');
    }
    if (name === 'Sydney' && Sydney.corrupt) variants.push('corrupt');
    if (name === 'Robin' && C.npc.Robin.dom >= 60) variants.push('bold');
    return this.lines.line([name], scene, ...variants);
  }

  // 脱队后不再知道这场战斗的结果。
  public remember(outcome: 'lost' | 'apart' | 'wounded' | 'spared' | 'killed'): void {
    const name = this.companion;
    if (name && !V.statFreeze && !V.frozenValues && !V.replayScene) maplebirch.npc.memory(name).record(trail, outcome);
  }

  public regrets(name: string, since: number): boolean {
    if (name === 'Kylar') return false;
    const events = maplebirch.npc.memory(name).history(trail, since);
    if (events.at(-1)?.data !== 'met' || events.at(-2)?.data !== 'killed') return false;
    return name === 'Robin' || (name === 'Sydney' && !Sydney.corrupt);
  }

  public meet(name: string): string {
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall(trail);
    if (!last || last.data === 'met') return '';
    const late = Time.date.timeStamp - last.at >= TimeConstants.secondsPerDay;
    const scene = last.data === 'apart' && late ? 'missing' : String(last.data);
    const text = this.line(name, scene);
    if (text) memory.record(trail, 'met');
    return text;
  }
}
