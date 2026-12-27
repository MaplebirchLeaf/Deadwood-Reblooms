import type { FinanceState } from '@/module/Finance';
import { company } from '@/module/Finance/Rules';

export default function convertFinance({ company: { board, shareholders, ascension, avery }, orphanage, real_estate }: FinanceState): void {
  // 住宅与高塔共用今天的试飞结果，落点由链接直接决定。
  const home = real_estate as typeof real_estate & { glide_scared_day?: number; flight_street?: string };
  if (home.glide_scared_day === Time.days) V.daily.glideScared = true;
  delete home.glide_scared_day;
  delete home.flight_street;
  // 旧档每次推进仪式都保留了前一阶段的标志，取最终到达的阶段。
  if ('proposed' in ascension) {
    const stages = ['proposed', 'accepted', 'ascended', 'recognized'] as const;
    const old = ascension as Partial<Record<(typeof stages)[number], boolean>>;
    for (const stage of stages) {
      if (old[stage]) ascension.stage = stage;
      delete old[stage];
    }
  }
  // 保留进行中的牌局及买入方式，已散局只需记下离桌日期。
  const cards = avery.cards as typeof avery.cards & { active?: boolean; closed?: boolean; hands?: number };
  if ('active' in cards) {
    if (!cards.active) {
      cards.mode = null;
      cards.bank_payment = false;
      delete cards.table;
    }
    if (!cards.closed) cards.day = null;
    delete cards.active;
    delete cards.closed;
    delete cards.hands;
  }
  // 两份房租都买断的存档已恢复单人租金，只需取消原版代付标记。
  if (orphanage.pc_bought_out && orphanage.robin_bought_out) V.robin.rent.pcPaysForRobin = false;
  if (board.listed_day !== null && !board.issue_price) board.issue_price = company.listing.initial_price;
  // 已签的整期拨款转为实付，已消耗部分不再重复计入。新签的赶工费另算。
  const project = shareholders.project;
  if (!project) return;
  const stage = company.governance.tower_stages.find(item => item.stage === project.stage);
  if (stage && project.cost_per_point === stage.budget / stage.points) {
    shareholders.project_spent += project.remaining;
    shareholders.project = null;
  }
}
