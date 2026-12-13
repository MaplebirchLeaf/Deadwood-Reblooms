import templates from './StateTemplates';
import Random from './DeadwoodReblooms/Random';
import Module from './Module';
import V2 from '../migrations/V2';
import Daily from '../migrations/Daily';
import Whitney from '../migrations/Whitney';
import Transport from '../migrations/Transport';
import Guide from './DeadwoodReblooms/Guide';
import BaileyRent from './DeadwoodReblooms/BaileyRent';

// 使用 boot.json 的模组名识别已加载模组。只关闭重叠的本模组模块，不改动玩家安装的外部模组。
const overlappingMods = {
  LongerCombat: ['LongerCombat'],
  MoreLoveInterestsAndNPCAvatars: ['More Love Interests Mod', 'NPC Avatars Mod'],
  Romance: ['DomRobin'],
  LifeSimulation: ['DoLSims'],
  BirdTower: ['BabyHawk']
} as const;

type OverlappingModule = keyof typeof overlappingMods;
const retiredPassages = new Map([
  ['Deadwood Reblooms Farm Projects', 'Farm Upgrades'],
  ['Deadwood Reblooms Farm Partnership', 'Farm Upgrades'],
  ['Deadwood Reblooms Transport Repair', 'Deadwood Reblooms Transport Menu'],
  ['Deadwood Reblooms Orphanage Donation Receipt', 'Deadwood Reblooms Orphanage Donation Inspection'],
  ['Deadwood Reblooms Temple Confess Self Sydney Interrupted', 'Deadwood Reblooms Temple Confess Self Sydney Sex Finish'],
  ['Deadwood Reblooms Temple Confess Self Sydney Interrupted Wait', 'Deadwood Reblooms Temple Confess Self Sydney Sex Finish'],
  ['Deadwood Reblooms Temple Confess Self Sydney Interrupted Tease', 'Deadwood Reblooms Temple Confess Self Sydney Sex Finish']
]);

class DeadwoodReblooms extends Module {
  static readonly options = {
    modhint: 'disabled' as 'disabled' | 'mobile' | 'desktop',
    bodywriting: false as boolean,
    baileyRent: false as boolean,
    mobile_status_bars: false as boolean,
    mobile_history: false as boolean,
    hideEarSlimeParasites: false as boolean
  };

  public readonly guide: Guide;
  public hint?: ReturnType<Guide['bind']>;
  public readonly random = new Random(this.core);
  public readonly rent = new BaileyRent();

  public constructor(core: typeof maplebirch) {
    super(core, 'DeadwoodReblooms');
    this.guide = new Guide(core);
  }

  private get overlapping(): Set<OverlappingModule> {
    const loaded = new Set(this.core.host.modLoader.modUtils.getModListNameNoAlias());
    const conflicts = new Set<OverlappingModule>();
    for (const name of Object.keys(overlappingMods) as OverlappingModule[]) if (overlappingMods[name].some(id => loaded.has(id))) conflicts.add(name);
    return conflicts;
  }

  public get rng(): number {
    return this.random.source.percent();
  }

  /** 链接区只跟随当前菜单已有的目的地，不匹配翻译后的链接文字。 */
  public link(passage: string): boolean {
    return !!document.querySelector(`#passage-content a[data-passage="${CSS.escape(passage)}"]`);
  }

  public open(): void {
    this.core.SugarCube.Wikifier.wikifyEval("<<maplebirchReplace 'deadwood-reblooms-hint' 'title'>>");
  }

  public bindHint(): void {
    const textbox = document.querySelector<HTMLInputElement>('#deadwood-reblooms-guide-search input[type="text"]');
    const content = document.querySelector<HTMLElement>('#modhint-content');
    if (!textbox || !content) return;
    this.hint = this.guide.bind(textbox, content);
  }

  public async preInit(): Promise<void> {
    const store = this.core.services.indexedDB;
    const initialized = await store.with('settings', 'readonly', tx => tx.objectStore('settings').get('DeadwoodReblooms'));
    const states = Object.fromEntries((initialized ? [] : [...this.overlapping]).filter(name => this.core.get(name)).map(name => [name, false]));
    try {
      const changed = Object.keys(states).length ? await this.core.services.gui.setModuleStates(states) : false;
      if (!initialized) await store.with('settings', 'readwrite', tx => tx.objectStore('settings').put({ key: 'DeadwoodReblooms', value: true }));
      if (changed) {
        location.reload();
        return;
      }
    } catch (error) {
      this.log('Failed to initialise Deadwood module settings', 'ERROR', error);
    }
    const paths = this.core.tool.migration.create().utils;
    const archive = new V2(paths, name => this.core.SugarCube.Story.has(name));
    Module.restore(this.core, (variables, moment) => {
      const migrated = archive.variables(variables);
      Daily.restore(variables, paths);
      Whitney.restore(variables, moment);
      Transport.restore(variables);
      if (moment) moment.title = retiredPassages.get(moment.title) ?? moment.title;
      const passage = retiredPassages.get(variables.passage);
      if (passage) variables.passage = passage;
      return migrated;
    });
    this.core.dynamic.regTimeEvent('onDay', 'deadwood-reblooms-daily', {
      exact: true,
      cond: () => !V.statFreeze && !V.replayScene,
      action: () => (V.DeadwoodReblooms.daily = clone(templates.DeadwoodReblooms.daily))
    });
    this.core.tool.onInit(() => setup.maplebirch.hint.push('<<= maplebirch.get("DeadwoodReblooms").guide.render()>>'));
    this.core.once(':storyready', () => {
      // 衣物插件晚于原版总目录加载。副手复用主手物品，只收录原件。
      for (const slot of ['head', 'face', 'neck', 'upper', 'lower', 'handheld', 'feet']) setup.clothes.all.pushUnique(...setup.clothes[slot]);
    });
    this.core.var.options.define(DeadwoodReblooms.options);
    super.preInit();
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly DeadwoodReblooms: DeadwoodReblooms;
  }
}

export default DeadwoodReblooms;
