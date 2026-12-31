import Sydney from './Sydney';
import Invitations from '../DeadwoodReblooms/Invitations';
import Blood from '../MoreTransformations/Vampire/Blood';
import type Kin from './Kin';

const sun = 'deadwood-reblooms:kin-sun';
const request = 'deadwood-reblooms:kin-request';

export default class Daily {
  public constructor(private readonly kin: Kin) {}

  public apply(core: typeof maplebirch): void {
    const widget = 'deadwood-reblooms-kin-daylight';
    const passage = ['Kylar Walk In The Park 2', 'Temple Garden Encourage Sydney', 'Temple Garden Join Sydney'];
    // 同一次帮忙可能转去买水。优先沿用摊前的结算点，单开时只在原版留摊分支显示。
    if (core.get('Romance')) {
      core.tool.macro.before('deadwood-reblooms-robin-lemonade-help', function () {
        new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-kin-daylight>>');
      });
    } else passage.push("Robin's Lemonade Help");
    core.tool.addTo('BeforeLinkZone', { passage, widget });
  }

  // 从开始缺血算起。回供后立即饥渴，晒伤只影响这一次进食。
  public thirst(name: string, last: { at: number; data?: unknown }, hours: number): number {
    if (last.data === 'took') return hours;
    return hours - (maplebirch.npc.memory(name).recall(sun)?.id === last.at ? 36 : 48);
  }

  public meet(name: string): string {
    if (!this.kin.lines.names.includes(name) || V.combat || V.eventforced || V.nextPassage || V.nextPassageCheck || V.possessed || V.statFreeze || V.frozenValues || V.replayScene) return '';
    if (V.location === 'home' && name === 'Robin' && maplebirch.npc.Schedule.get(name).location !== 'orphanage') return '';
    if (V.passage === 'Manor Kylar' && !Invitations.kylarHome(maplebirch.npc.Schedule.get(name).location)) return '';
    if (V.passage === 'Temple Sydney' && (V.phase !== 1 || V.sydney_templeWork !== 'pray' || T.sydney_location !== 'temple')) return '';
    if (V.ivoryWraith.mimic.npc === name || !Invitations.available(name)) return '';
    const pursuit = this.kin.pursuit.meet(name);
    if (pursuit) return pursuit;
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall('deadwood-reblooms:kin');
    if (last?.data !== 'cured' || Time.date.timeStamp - last.at < TimeConstants.secondsPerDay) return '';
    return memory.record(request, 'well', 'well:' + last.count) ? this.line(name, 'well') : '';
  }

  public ask(name: string, stage: string): string {
    const feeding = stage === 'hungry';
    if (feeding && !this.kin.exchange(name)) return '';
    if (!feeding && stage !== 'starved' && stage !== 'faded' && !this.kin.treatment.includes(stage)) return '';
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall('deadwood-reblooms:kin')!;
    if ((feeding && Time.date.timeStamp - last.at < TimeConstants.secondsPerHour) || !memory.record(request, stage, stage + ':' + last.count)) return '';
    return this.line(name, feeding ? 'ask' : 'ask_' + stage);
  }

  public line(name: string, scene: string): string {
    if (scene === 'fangs') {
      const last = maplebirch.npc.memory(name).recall('deadwood-reblooms:kin');
      if (last?.data === 'hunted' && Time.date.timeStamp - last.at < TimeConstants.secondsPerDay) scene = 'after';
    }
    const variants: string[] = [];
    if (maplebirch.get('MoreTransformations')?.undead.active) variants.push('undead');
    if (name === 'Sydney') {
      if (Sydney.corrupt) variants.push('corrupt');
      if (V.templePromised === name) variants.push('promise');
    }
    if (name === 'Robin' && C.npc.Robin.dom >= 60) variants.push('bold');
    if (name === 'Kylar' && scene === 'well' && V.passage !== 'Manor Kylar') variants.push('away');
    if (name === 'Kylar' && scene === 'seeking' && Invitations.kylarAbduction?.reply === 'escape') variants.push('escape');
    return this.kin.lines.line([name], scene, ...variants);
  }

  public work(name: string, quarters = false): string {
    if (
      !maplebirch.get('MoreTransformations') ||
      V.ivoryWraith.mimic.npc === name ||
      V.statFreeze ||
      V.replayScene ||
      V.frozenValues ||
      V.nextPassage ||
      V.nextPassageCheck ||
      V.eventforced ||
      V.combat
    )
      return '';
    if (maplebirch.npc.Transformation.level(name, 'vampire') !== 2) return '';
    const stage = this.kin.stage(name);
    if (quarters) return stage === 'hungry' || stage === 'starved' ? this.line(name, 'linen') : '';
    // 从大厅触发的两段花园事件沿用室内的 $outside。
    if (!V.outside && V.passage.startsWith('Temple Garden ')) {
      if (Weather.solarEclipse || Weather.isOvercast || !Weather.current.tanningModifier || Weather.activeRenderer.orbitals.sun.getFactor(Time.date) <= 0) return '';
    } else if (!Blood.sun()) return '';
    const rest = V.passage === 'Temple Garden Join Sydney';
    if (V.worn.handheld.integrity > 0 && V.worn.handheld.type.includes('shade')) return this.line(name, rest ? 'restShade' : 'shade');
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall('deadwood-reblooms:kin');
    if (last && stage === 'fangs') memory.record(sun, undefined, last.at);
    return this.line(name, rest ? 'restSun' : 'sun');
  }
}
