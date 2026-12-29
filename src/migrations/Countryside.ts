export default function convertCountryside(): void {
  const orchard = V.Orchard;
  if (!orchard || V.Countryside) return;

  const { winery } = orchard;
  const line = winery.automation;
  // 2.5.8 也会在改排班时记下当天，避免当天再开工或发货。
  if (line.day > line.report.day) line.report = { day: line.day };
  if (line.supply_day === line.report.day) line.report.delivery = 'off';
  delete line.installed;
  delete line.day;
  delete line.supply_day;
  delete winery.shop_settled_week;
  delete orchard.contract_result;
  delete orchard.worker.quit_day;
  delete orchard.version;

  const carrier = V.per_npc?.deadwood_orchard_carrier;
  if (carrier) delete carrier.laboratory_report;
  const report = V.per_npc?.deadwood_orchard_worker?.orchard_report;
  if (report && carrier?.orchard_delivery?.day === report.day) {
    delete report.delivered;
    delete report.income;
  }

  Object.assign(V, { Countryside: { orchard, knowledge: winery.installed ? ['wine'] : [] } });
  delete V.Orchard;
}
