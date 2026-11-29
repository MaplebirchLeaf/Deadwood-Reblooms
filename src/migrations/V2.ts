import Finance from './Finance';
import Robin from './Robin';
import fields from './fields.json';

type Data = Record<string, any>;
type Paths = ReturnType<typeof maplebirch.tool.migration.create>['utils'];

const roots = {
  RobinExpansion: 'Romance.robin',
  SydneyExpansion: 'Romance.sydney',
  WhitneyExpansion: 'Romance.whitney',
  KylarExpansion: 'Romance.kylar',
  Psyche: 'Resolve',
  Orchard: 'Countryside.orchard'
} as const;
const shared = ['DeadwoodReblooms', 'LifeSimulation', 'StreetLife', 'Finance', 'Transport', 'CelestialAnomalies', 'BirdTower', 'MoreTransformations'];
const breakthroughs = [
  'attitudes',
  'orphan_events',
  'lock',
  'traits',
  'divine_transformations',
  'physique',
  'exhibitionism',
  'deviancy',
  'promiscuity',
  'hand_grip',
  'npc_double_penetration',
  'willpower'
];
const passageFields = [
  'Transport.return_passage',
  'Finance.newspaper.return_passage',
  'Finance.real_estate.return_passage',
  'MoreTransformations.harbour.zephyr.origin',
  'Romance.robin.meteor_return',
  'Resolve.episode.passage',
  'LifeSimulation.pool_party.return_passage',
  'Countryside.remy.pregnancy.origin'
];

/** 在框架填入当前模块默认值之前转换导入的历史。当前游戏和新档均不借作中转。 */
export default class V2 {
  public constructor(
    private readonly paths: Paths,
    private readonly hasPassage: (name: string) => boolean
  ) {}

  public static init(core: typeof maplebirch): void {
    const archive = new V2(core.tool.migration.create().utils, name => core.SugarCube.Story.has(name));
    core.on(':onLoad', save => {
      for (const moment of save.saveObj.state.history) archive.variables(moment.variables);
    });
    core.once(':sugarcube', () => {
      // 刷新从上一场会话恢复时不会触发读档事件；活动变量是历史节点的独立副本。
      $(document).one(':historyupdate.deadwood-reblooms-migration', () => {
        for (const moment of core.SugarCube.State.history) archive.variables(moment.variables);
        archive.variables(core.SugarCube.State.variables);
      });
    });
  }

  public variables(v: Data): void {
    const old = this.legacy(v);
    if (old) this.upgrade(v);
    if (this.record(v.frozenValues) && (old || this.legacy(v.frozenValues))) this.upgrade(v.frozenValues);
  }

  private legacy(v: Data): boolean {
    return Object.keys(roots).some(key => this.record(v[key])) || this.record(v.VanillaPlus) || shared.some(key => this.oldVersion(v[key]?.version));
  }

  private oldVersion(value: unknown): boolean {
    return typeof value === 'string' && /^2(?:\.|$)/.test(value);
  }

  private record(value: unknown): value is Data {
    return !!value && typeof value === 'object' && !Array.isArray(value);
  }

  private upgrade(v: Data): void {
    Finance.upgrade(v);
    Robin.upgrade(v);
    for (const [path, keys] of Object.entries(fields)) {
      const node = this.paths.path(v, path);
      const data = node && node.parent[node.key];
      if (!this.record(data)) continue;
      for (const key of keys)
        this.move(
          data,
          key,
          key.replace(/[A-Z]/g, letter => '_' + letter.toLowerCase())
        );
    }

    this.move(v, 'LifeSimulation.medicine', 'Resolve.medicine');
    this.move(v, 'Orchard.remy', 'Countryside.remy');
    for (const key of breakthroughs) this.move(v, 'VanillaPlus.' + key, 'Breakthroughs.' + key);
    for (const key of [...Object.keys(roots), ...shared]) {
      if (this.oldVersion(v[key]?.version) || v[key]?.version === '0.0.0') delete v[key].version;
    }
    for (const [from, to] of Object.entries(roots)) this.move(v, from, to);
    delete v.VanillaPlus;

    for (const use of Object.values(v.Resolve?.medicine?.uses ?? {})) if (this.record(use)) this.move(use, 'settledDay', 'settled_day');
    for (const [key, npc] of Object.entries(v.per_npc ?? {})) {
      if (key.startsWith('deadwood_street_heist_') && this.record(npc)) this.move(npc, 'heist.businessDay', 'heist.business_day');
    }
    if (Array.isArray(v.NPCList)) {
      for (const npc of v.NPCList) {
        if (!this.record(npc?.VanillaPlus)) continue;
        this.move(npc, 'VanillaPlus.npcDoublePenetration', 'Breakthroughs.npc_double_penetration');
        this.move(npc, 'VanillaPlus.npc_double_penetration', 'Breakthroughs.npc_double_penetration');
        if (!Object.keys(npc.VanillaPlus).length) delete npc.VanillaPlus;
      }
    }

    // 旧版一次性选择已退出玩法，不能把它们当作新的一次喂食、改约或战斗。
    for (const path of [
      'DeadwoodReblooms.daily.swimming',
      'Transport.helmet',
      'BirdTower.seen.cooked_fish',
      'BirdTower.scene.feeding_id',
      'Romance.robin.rent_separated',
      'Romance.robin.fight_resolution_day',
      'Romance.robin.asylum.tentacle_failures',
      'Finance.real_estate.outings.plan.moved',
      'Breakthroughs.physique.panic',
      'Breakthroughs.physique.heroic',
      'Breakthroughs.physique.farm',
      'Breakthroughs.physique.pound',
      'Breakthroughs.exhibitionism.swimming',
      'Breakthroughs.exhibitionism.ballroom',
      'Breakthroughs.exhibitionism.highStreet',
      'Breakthroughs.exhibitionism.highStreetRun',
      'Breakthroughs.deviancy.wildsong',
      'Breakthroughs.deviancy.conducting',
      'Breakthroughs.deviancy.conducted',
      'Breakthroughs.willpower.wraith',
      'Breakthroughs.willpower.schism',
      'Breakthroughs.willpower.vigil'
    ])
      this.paths.remove(v, path);
    if (v.Transport?.notice === 'helmet') v.Transport.notice = null;

    for (const path of passageFields) {
      const ref = this.paths.path(v, path);
      if (!ref) continue;
      const old = ref.parent[ref.key];
      if (typeof old !== 'string') continue;
      const title = this.title(old);
      if (old !== title) ref.parent[ref.key] = title;
    }
  }

  private title(name: string): string {
    let candidate: string;
    if (name === 'Deadwood Psyche Recovery') candidate = 'Deadwood Reblooms Resolve Recovery';
    else if (/^Deadwood (?!Reblooms )/.test(name)) candidate = name.replace('Deadwood ', 'Deadwood Reblooms ');
    else if (/^(?:Lake Mason |Mason Pond |Ominous Mirror$|Temple Confess Self Sydney |Home (?:Doctor|Orphan Judge|Erection Lesson|Masturbation Lesson)\b)/.test(name))
      candidate = 'Deadwood Reblooms ' + name;
    else return name;
    return !this.hasPassage(name) && this.hasPassage(candidate) ? candidate : name;
  }

  /** 只有来源键存在才创建目标。已有账目、数组、零值和显式 null 均以目标为准。 */
  private move(v: Data, from: string, to: string): void {
    const source = this.paths.path(v, from);
    if (!source || !Object.hasOwn(source.parent, source.key)) return;
    const parts = to.split('.');
    const last = parts.pop()!;
    let parent = v;
    for (const part of parts) {
      if (!Object.hasOwn(parent, part)) parent[part] = {};
      if (!this.record(parent[part])) {
        delete source.parent[source.key];
        return;
      }
      parent = parent[part];
    }
    const value = source.parent[source.key];
    if (!Object.hasOwn(parent, last)) parent[last] = value;
    else if (this.record(parent[last]) && this.record(value)) this.merge(parent[last], value);
    delete source.parent[source.key];
  }

  private merge(target: Data, source: Data): void {
    for (const [key, value] of Object.entries(source)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      if (!Object.hasOwn(target, key)) target[key] = value;
      else if (this.record(target[key]) && this.record(value)) this.merge(target[key], value);
    }
  }
}
