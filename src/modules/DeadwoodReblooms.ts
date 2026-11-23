// ./src/modules/DeadwoodReblooms.ts

import Hint_CN from '@/assets/hint/CN/Index.md';
import Hint_EN from '@/assets/hint/EN/Index.md';
import Hint_DeadwoodReblooms_CN from '@/assets/hint/CN/DeadwoodReblooms.md';
import Hint_DeadwoodReblooms_EN from '@/assets/hint/EN/DeadwoodReblooms.md';
import Hint_UnLockCheatAndCombatStatusDisplay_CN from '@/assets/hint/CN/UnLockCheatAndCombatStatusDisplay.md';
import Hint_UnLockCheatAndCombatStatusDisplay_EN from '@/assets/hint/EN/UnLockCheatAndCombatStatusDisplay.md';
import Hint_LongerCombat_CN from '@/assets/hint/CN/LongerCombat.md';
import Hint_LongerCombat_EN from '@/assets/hint/EN/LongerCombat.md';
import Hint_MoreLoveInterestsAndNPCAvatars_CN from '@/assets/hint/CN/MoreLoveInterestsAndNPCAvatars.md';
import Hint_MoreLoveInterestsAndNPCAvatars_EN from '@/assets/hint/EN/MoreLoveInterestsAndNPCAvatars.md';
import Hint_IncantationCheatCollection_CN from '@/assets/hint/CN/IncantationCheatCollection.md';
import Hint_IncantationCheatCollection_EN from '@/assets/hint/EN/IncantationCheatCollection.md';
import Hint_CelestialAnomalies_CN from '@/assets/hint/CN/CelestialAnomalies.md';
import Hint_CelestialAnomalies_EN from '@/assets/hint/EN/CelestialAnomalies.md';
import Hint_Resolve_CN from '@/assets/hint/CN/Resolve.md';
import Hint_Resolve_EN from '@/assets/hint/EN/Resolve.md';
import Hint_MoreTransformations_CN from '@/assets/hint/CN/MoreTransformations.md';
import Hint_MoreTransformations_EN from '@/assets/hint/EN/MoreTransformations.md';
import Hint_NPCTransformations_CN from '@/assets/hint/CN/NPCTransformations.md';
import Hint_NPCTransformations_EN from '@/assets/hint/EN/NPCTransformations.md';
import Hint_NPCSidebarPortrait_CN from '@/assets/hint/CN/NPCSidebarPortrait.md';
import Hint_NPCSidebarPortrait_EN from '@/assets/hint/EN/NPCSidebarPortrait.md';
import Hint_Finance_CN from '@/assets/hint/CN/Finance.md';
import Hint_Finance_EN from '@/assets/hint/EN/Finance.md';
import Hint_FinanceBanking_CN from '@/assets/hint/CN/Finance/Banking.md';
import Hint_FinanceBanking_EN from '@/assets/hint/EN/Finance/Banking.md';
import Hint_FinanceBusiness_CN from '@/assets/hint/CN/Finance/Business.md';
import Hint_FinanceBusiness_EN from '@/assets/hint/EN/Finance/Business.md';
import Hint_FinanceInsurance_CN from '@/assets/hint/CN/Finance/Insurance.md';
import Hint_FinanceInsurance_EN from '@/assets/hint/EN/Finance/Insurance.md';
import Hint_FinanceHomes_CN from '@/assets/hint/CN/Finance/Homes.md';
import Hint_FinanceHomes_EN from '@/assets/hint/EN/Finance/Homes.md';
import Hint_StreetLife_CN from '@/assets/hint/CN/StreetLife.md';
import Hint_StreetLife_EN from '@/assets/hint/EN/StreetLife.md';
import Hint_Breakthroughs_CN from '@/assets/hint/CN/Breakthroughs.md';
import Hint_Breakthroughs_EN from '@/assets/hint/EN/Breakthroughs.md';
import Hint_Romance_CN from '@/assets/hint/CN/Romance.md';
import Hint_Romance_EN from '@/assets/hint/EN/Romance.md';
import Hint_Sydney_CN from '@/assets/hint/CN/Romance/Sydney.md';
import Hint_Sydney_EN from '@/assets/hint/EN/Romance/Sydney.md';
import Hint_Robin_CN from '@/assets/hint/CN/Romance/Robin.md';
import Hint_Robin_EN from '@/assets/hint/EN/Romance/Robin.md';
import Hint_Whitney_CN from '@/assets/hint/CN/Romance/Whitney.md';
import Hint_Whitney_EN from '@/assets/hint/EN/Romance/Whitney.md';
import Hint_Kylar_CN from '@/assets/hint/CN/Romance/Kylar.md';
import Hint_Kylar_EN from '@/assets/hint/EN/Romance/Kylar.md';
import Hint_LifeSimulation_CN from '@/assets/hint/CN/LifeSimulation.md';
import Hint_LifeSimulation_EN from '@/assets/hint/EN/LifeSimulation.md';
import Hint_Equipment_CN from '@/assets/hint/CN/Equipment.md';
import Hint_Equipment_EN from '@/assets/hint/EN/Equipment.md';
import Hint_DynamicMusic_CN from '@/assets/hint/CN/DynamicMusic.md';
import Hint_DynamicMusic_EN from '@/assets/hint/EN/DynamicMusic.md';
import Hint_Countryside_CN from '@/assets/hint/CN/Countryside.md';
import Hint_Countryside_EN from '@/assets/hint/EN/Countryside.md';
import Hint_BirdTower_CN from '@/assets/hint/CN/BirdTower.md';
import Hint_BirdTower_EN from '@/assets/hint/EN/BirdTower.md';
import Hint_Transport_CN from '@/assets/hint/CN/Transport.md';
import Hint_Transport_EN from '@/assets/hint/EN/Transport.md';
import Hint_Credits_CN from '@/assets/hint/CN/Credits.md';
import Hint_Credits_EN from '@/assets/hint/EN/Credits.md';
import { defaults } from './constants/deadwood-reblooms';
import Random from './DeadwoodReblooms/Random';
import Module from './Module';
import Guide from './Guide';

// prettier-ignore
const guideSections = {
  DeadwoodReblooms:                  { EN: Hint_DeadwoodReblooms_EN                 , CN: Hint_DeadwoodReblooms_CN                 , title: { EN: 'Core features'               , CN: '基础功能' } },
  UnLockCheatAndCombatStatusDisplay: { EN: Hint_UnLockCheatAndCombatStatusDisplay_EN, CN: Hint_UnLockCheatAndCombatStatusDisplay_CN, title: { EN: 'Cheats and combat values'    , CN: '作弊入口与战斗数值' } },
  LongerCombat:                      { EN: Hint_LongerCombat_EN                     , CN: Hint_LongerCombat_CN                     , title: { EN: 'Longer encounters'           , CN: '更长遭遇战' } },
  MoreLoveInterestsAndNPCAvatars:    { EN: Hint_MoreLoveInterestsAndNPCAvatars_EN   , CN: Hint_MoreLoveInterestsAndNPCAvatars_CN   , title: { EN: 'Love interests and portraits', CN: '更多恋人与社交栏头像' } },
  IncantationCheatCollection:        { EN: Hint_IncantationCheatCollection_EN       , CN: Hint_IncantationCheatCollection_CN       , title: { EN: 'Cheat collection'            , CN: '作弊集' } },
  CelestialAnomalies:                { EN: Hint_CelestialAnomalies_EN               , CN: Hint_CelestialAnomalies_CN               , title: { EN: 'Celestial anomalies'         , CN: '天体异象' } },
  Resolve:                            { EN: Hint_Resolve_EN                           , CN: Hint_Resolve_CN                           , title: { EN: 'Resolve'                     , CN: '意志坚定' } },
  MoreTransformations:               { EN: Hint_MoreTransformations_EN              , CN: Hint_MoreTransformations_CN              , title: { EN: 'Transformations'             , CN: '更多转化' } },
  NPCTransformations:                { EN: Hint_NPCTransformations_EN               , CN: Hint_NPCTransformations_CN               , title: { EN: 'NPC transformations'         , CN: 'NPC 转化' } },
  NPCSidebarPortrait:                { EN: Hint_NPCSidebarPortrait_EN               , CN: Hint_NPCSidebarPortrait_CN               , title: { EN: 'Sidebar portraits'           , CN: 'NPC 侧边栏立绘' } },
  Finance:                           { EN: Hint_Finance_EN                          , CN: Hint_Finance_CN                          , title: { EN: 'Finance'                     , CN: '金融' } },
  FinanceBanking:                    { EN: Hint_FinanceBanking_EN                   , CN: Hint_FinanceBanking_CN                   , title: { EN: 'Banking and investing'       , CN: '银行与投资' }, subchapter: true },
  FinanceBusiness:                   { EN: Hint_FinanceBusiness_EN                  , CN: Hint_FinanceBusiness_CN                  , title: { EN: 'Business and governance'    , CN: '企业与治理' }, subchapter: true },
  FinanceInsurance:                 { EN: Hint_FinanceInsurance_EN                , CN: Hint_FinanceInsurance_CN                , title: { EN: 'Insurance'                   , CN: '保险服务' }, subchapter: true },
  FinanceHomes:                      { EN: Hint_FinanceHomes_EN                     , CN: Hint_FinanceHomes_CN                     , title: { EN: 'Homes and living'            , CN: '住宅与生活' }, subchapter: true },
  StreetLife:                        { EN: Hint_StreetLife_EN                       , CN: Hint_StreetLife_CN                       , title: { EN: 'Street Life'                 , CN: '街头生活' } },
  Breakthroughs:                     { EN: Hint_Breakthroughs_EN                    , CN: Hint_Breakthroughs_CN                    , title: { EN: 'Attribute breakthroughs'     , CN: '属性突破' } },
  Romance:                           { EN: Hint_Romance_EN                          , CN: Hint_Romance_CN                          , title: { EN: 'Romance'                     , CN: '恋人拓展' } },
  Sydney:                            { EN: Hint_Sydney_EN                           , CN: Hint_Sydney_CN                           , title: { EN: 'Sydney'                      , CN: '悉尼' }, subchapter: true },
  Robin:                             { EN: Hint_Robin_EN                            , CN: Hint_Robin_CN                            , title: { EN: 'Robin'                       , CN: '罗宾' }, subchapter: true },
  Whitney:                           { EN: Hint_Whitney_EN                          , CN: Hint_Whitney_CN                          , title: { EN: 'Whitney'                     , CN: '惠特尼' }, subchapter: true },
  Kylar:                             { EN: Hint_Kylar_EN                            , CN: Hint_Kylar_CN                            , title: { EN: 'Kylar'                       , CN: '凯拉尔' }, subchapter: true },
  LifeSimulation:                    { EN: Hint_LifeSimulation_EN                   , CN: Hint_LifeSimulation_CN                   , title: { EN: 'Life Simulation'             , CN: '模拟人生' } },
  Equipment:                         { EN: Hint_Equipment_EN                        , CN: Hint_Equipment_CN                        , title: { EN: 'Carry and equipment'         , CN: '携带与装备' } },
  Countryside:                       { EN: Hint_Countryside_EN                      , CN: Hint_Countryside_CN                      , title: { EN: 'Countryside'                 , CN: '田园纪事' } },
  BirdTower:                         { EN: Hint_BirdTower_EN                        , CN: Hint_BirdTower_CN                        , title: { EN: 'Bird Tower'                  , CN: '高塔扩展' } },
  Transport:                         { EN: Hint_Transport_EN                        , CN: Hint_Transport_CN                        , title: { EN: 'Transport'                   , CN: '交通' } },
  DynamicMusic:                      { EN: Hint_DynamicMusic_EN                     , CN: Hint_DynamicMusic_CN                     , title: { EN: 'Dynamic Music'               , CN: '动态音乐' } },
  Credits:                           { EN: Hint_Credits_EN                          , CN: Hint_Credits_CN                          , title: { EN: 'Credits and sources'         , CN: '致谢与素材来源' } }
} as const;

const guideGroups = [
  { title: ['Getting started', '初次游玩'], sections: ['DeadwoodReblooms'] },
  { title: ['People and relationships', '人物与关系'], sections: ['Romance', 'Sydney', 'Robin', 'Whitney', 'Kylar', 'MoreLoveInterestsAndNPCAvatars'] },
  { title: ['Everyday life', '城镇日常'], sections: ['LifeSimulation', 'Transport', 'StreetLife'] },
  { title: ['Business and property', '经营与置业'], sections: ['Finance', 'FinanceBanking', 'FinanceBusiness', 'FinanceInsurance', 'FinanceHomes'] },
  { title: ['Game mechanics', '游戏机制'], sections: ['Resolve', 'Equipment', 'Breakthroughs', 'CelestialAnomalies', 'NPCTransformations', 'LongerCombat'] },
  { title: ['Exploration and stories', '探索与剧情'], sections: ['Countryside', 'MoreTransformations', 'BirdTower'] },
  { title: ['Visuals and audio', '画面与音频'], sections: ['NPCSidebarPortrait', 'DynamicMusic'] },
  { title: ['Tools', '工具'], sections: ['UnLockCheatAndCombatStatusDisplay', 'IncantationCheatCollection'] },
  { title: ['Appendix', '附录'], sections: ['Credits'] }
] as const satisfies readonly { title: readonly [string, string]; sections: readonly (keyof typeof guideSections)[] }[];

// 使用 boot.json 的模组名识别已加载模组。只关闭重叠的本模组模块，不改动玩家安装的外部模组。
const overlappingMods = {
  LongerCombat: ['LongerCombat'],
  MoreLoveInterestsAndNPCAvatars: ['More Love Interests Mod', 'NPC Avatars Mod'],
  Romance: ['DomRobin'],
  LifeSimulation: ['DoLSims'],
  BirdTower: ['BabyHawk']
} as const;

type OverlappingModule = keyof typeof overlappingMods;

interface BaileyRentSnapshot {
  refusedTotal: number;
  rentStage: number;
  confiscation: { value: number; day: number } | null;
}

class BaileyRent {
  private previous?: BaileyRentSnapshot;

  public constructor(private readonly core: typeof maplebirch) {}

  private get snapshot(): BaileyRentSnapshot {
    const refusedTotal = Number(V.baileyRefusedToPayTotalStat);
    const rentStage = Number(V.rentStage);
    const hold = V.bailey_confiscation;
    const confiscation =
      hold && Array.isArray(hold.items) && Number.isFinite(Number(hold.day))
        ? {
            value: hold.items.reduce((total: number, item: { value?: unknown }) => total + Math.max(0, Number(item.value) || 0), 0),
            day: Number(hold.day)
          }
        : null;
    return {
      refusedTotal: Number.isFinite(refusedTotal) ? refusedTotal : 0,
      rentStage: Number.isFinite(rentStage) ? rentStage : 0,
      confiscation
    };
  }

  private reconcile(previous: BaileyRentSnapshot): void {
    // 用前后状态差分追踪原版贝利结算，避免覆盖原版多处分支的租金逻辑。
    const current = this.snapshot;
    if (current.rentStage > previous.rentStage) V.DeadwoodReblooms.bailey_rent_debt = 0;
    else if (current.refusedTotal > previous.refusedTotal && V.options?.maplebirch?.baileyRent === true) this.update_debt();
    if (previous.confiscation && !current.confiscation && V.bailey_confiscation_lost === 1 && Time.days >= previous.confiscation.day + 8) this.update_debt(previous.confiscation.value);
  }

  private readonly sync = (): void => {
    if (this.previous) this.reconcile(this.previous);
    this.previous = this.snapshot;
  };

  private update_debt(confiscated_value?: number): void {
    if (!Number.isFinite(V.rentMoney) || (confiscated_value !== undefined && !Number.isFinite(confiscated_value))) return;
    const state = V.DeadwoodReblooms;
    const debt = Number.isFinite(state.bailey_rent_debt) ? Math.max(0, Math.floor(state.bailey_rent_debt)) : 0;
    const base_rent = Math.max(0, Math.floor(V.rentMoney) - debt);
    if (confiscated_value === undefined) {
      const child_rent = Number.isFinite(V.babyRent) ? Math.max(0, Math.floor(V.babyRent)) : 0;
      state.bailey_rent_debt = debt + base_rent + child_rent;
    } else {
      state.bailey_rent_debt = Math.max(0, debt - Math.max(0, Math.floor(confiscated_value)));
    }
    V.rentMoney = base_rent + state.bailey_rent_debt;
  }

  public preInit(): void {
    this.core.on(':variable', () => (this.previous = this.snapshot), 'Deadwood Reblooms Bailey Rent');
    this.core.dynamic.regTimeEvent('onBefore', 'DeadwoodRebloomsBaileyRentBefore', {
      action: this.sync
    });
    this.core.dynamic.regTimeEvent('onAfter', 'DeadwoodRebloomsBaileyRentAfter', {
      action: this.sync
    });
  }
}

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
  private readonly baileyRent: BaileyRent;

  public constructor(core: typeof maplebirch) {
    super(core, 'DeadwoodReblooms', defaults);
    this.baileyRent = new BaileyRent(core);
    this.guide = new Guide(core);
  }

  public get wiki(): string {
    return this.guide.render(
      'deadwood-reblooms-guide',
      lanSwitch(Hint_EN, Hint_CN),
      guideGroups.flatMap(group => {
        const category = lanSwitch(...group.title);
        return group.sections.map(name => {
          const section = guideSections[name];
          const title = lanSwitch(section.title.EN, section.title.CN);
          const subchapter = 'subchapter' in section;
          return { id: name, title, category, content: lanSwitch(section.EN, section.CN), subchapter, module: subchapter || name === 'Credits' ? undefined : name };
        });
      })
    );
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
    const enabled = new Set(Object.keys(this.core.services.modules.dependencyGraph).filter(name => this.core.get(name)));
    const store = this.core.services.indexedDB;
    const initialized = await store.with('settings', 'readonly', tx => tx.objectStore('settings').get('DeadwoodReblooms'));
    const states = Object.fromEntries((initialized ? [] : [...this.overlapping]).filter(name => enabled.has(name)).map(name => [name, false]));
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
    this.baileyRent.preInit();
    this.core.dynamic.regTimeEvent('onDay', 'deadwood-reblooms-daily', {
      exact: true,
      cond: () => !V.statFreeze && !V.replayScene,
      action: () => (V.DeadwoodReblooms.daily = clone(defaults.daily))
    });
    this.core.tool.onInit(() => setup.maplebirch.hint.push('<<= maplebirch.get("DeadwoodReblooms").wiki>>'));
    this.core.once(':storyready', () => {
      // 保留各分支的原生总列表，衣物插件追加的上下装只补入一次。
      for (const item of [...setup.clothes.upper, ...setup.clothes.lower]) if (!setup.clothes.all.includes(item)) setup.clothes.all.push(item);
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
