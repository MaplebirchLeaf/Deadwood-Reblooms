import { renameNPC, renameWardrobe } from './Names';
import type { FinanceState } from '@/module/Finance';

// 2.5.8 的筹码和未结束的牌局属于模拟人生。在金融补全默认值之前整桌转交。
export function moveCasino(): void {
  const life = V.LifeSimulation;
  if (!life || !('casino' in life) || V.Finance?.casino) return;
  const casino = life.casino as FinanceState['casino'] & {
    landry_visit?: boolean;
    statistics: { bank_in?: number; bank_out?: number; wren_hands?: number };
  };
  if (!casino.watch?.joined) delete casino.watch;
  delete casino.landry_visit;
  delete casino.statistics.bank_in;
  delete casino.statistics.bank_out;
  delete casino.statistics.wren_hands;
  V.Finance ??= {} as FinanceState;
  V.Finance.casino = casino;
  delete life.casino;
}

export default function convertFinance(state: FinanceState): void {
  const {
    company: { shareholders, ascension, avery },
    orphanage,
    real_estate
  } = state;
  if (!('proposed' in ascension)) return;
  for (const key of ['company_accountant', 'company_sales', 'property_manager']) renameNPC('deadwood_' + key);
  for (const id of ['domus', 'barb', 'high', 'cliff', 'danube', 'penthouse']) {
    renameWardrobe('deadwood_' + id);
    renameNPC('deadwood_property_tenant_' + id);
    for (const role of ['housekeeper', 'cook', 'steward', 'guard']) {
      const npc = V.per_npc[renameNPC(`deadwood_home_${id}_${role}`)];
      if (!npc?.deadwood_work) continue;
      const { last, day, private: privacy } = npc.deadwood_work;
      npc.deadwood_reblooms_work = { last, day, private: privacy };
      delete npc.deadwood_work;
    }
  }
  if ('version' in state) delete state.version;
  // 住宅与高塔共用今天的试飞结果，落点由链接直接决定。
  const home = real_estate as typeof real_estate & { glide_scared_day?: number; flight_street?: string };
  if (home.glide_scared_day === Time.days) V.daily.glideScared = true;
  delete home.glide_scared_day;
  delete home.flight_street;
  // 旧档每次推进仪式都保留了前一阶段的标志，取最终到达的阶段。
  const stages = ['proposed', 'accepted', 'ascended', 'recognized'] as const;
  const old = ascension as Partial<Record<(typeof stages)[number], boolean>>;
  for (const stage of stages) {
    if (old[stage]) ascension.stage = stage;
    delete old[stage];
  }
  // 保留进行中的牌局及买入方式，已散局只需记下离桌日期。
  const cards = avery.cards as typeof avery.cards & { active?: boolean; closed?: boolean; hands?: number };
  if (!cards.active) {
    cards.mode = null;
    cards.bank_payment = false;
    delete cards.table;
  }
  if (!cards.closed) cards.day = null;
  delete cards.active;
  delete cards.closed;
  delete cards.hands;
  // 两份房租都买断的存档已恢复单人租金，只需取消原版代付标记。
  if (orphanage.pc_bought_out && orphanage.robin_bought_out) V.robin.rent.pcPaysForRobin = false;
  // 已签的整期拨款转为实付，已消耗部分不再重复计入。新签的赶工费另算。
  if (shareholders.project) {
    shareholders.project_spent += shareholders.project.remaining;
    shareholders.project = null;
  }
}
