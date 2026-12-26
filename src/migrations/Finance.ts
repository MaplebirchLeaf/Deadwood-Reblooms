import type { FinanceState } from '@/module/Finance';
import { company } from '@/module/Finance/Rules';

export default function convertFinance({ company: { board, shareholders }, orphanage }: FinanceState): void {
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
