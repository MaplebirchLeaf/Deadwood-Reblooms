import yaml from '@/assets/StreetLife/inquiry.yaml';
import type StreetLife from '../StreetLife';

type Line = [string, string];
interface Report {
  charge: Line;
  question: Line;
  report: Line;
  detail: Line;
  finding: Line;
  notice: string;
}

const reports = Object.entries(maplebirch.yaml.load(yaml) as Record<string, Report>).map(([id, entry]) => ({ key: 'deadwood-reblooms:' + id, ...entry }));
const statement = 'deadwood-reblooms:statement';
const finding = 'deadwood-reblooms:finding';

export default class Inquiry {
  public constructor(private readonly street: StreetLife) {}

  public static charges(): void {
    for (const { key, charge } of reports) Object.defineProperty(setup.crimeDescs, key, { configurable: true, enumerable: true, get: () => lanSwitch(...charge) });
  }

  // 原版 crimeDown 减少罪数却保留事件。审判时只列最近仍有效的案子。
  public prune(): void {
    const events = V.crime.events;
    const entries = reports.flatMap(({ key }) => (events[key] ?? []).map(({ date }: { date: number }) => ({ key, date })));
    const excess = entries.length - C.crime.thieveryCount;
    if (excess <= 0) return;
    for (const { key } of entries.sort((a, b) => a.date - b.date).slice(0, excess)) {
      if (events[key].length === 1) C.crime.clearEvents(null, key);
      else events[key].shift();
    }
  }

  // 只取已报案的劫案。撤销的计划、未动手的通风报信均不影响行情。
  public get reports(): Record<string, number> {
    return Object.fromEntries(reports.filter(item => V.crime.events[item.key]?.length).map(item => [item.key, 1]));
  }

  public get poster(): boolean {
    return window.crimeSumCurrent() >= 5000;
  }

  // 罪案来自原版报案记录。已经亲口说过的线索另由格兰特记住，销案不等于失忆。
  public get latest() {
    if (!C.crime.thievery) return;
    const told = this.street.core.npc.memory('Grant').history(statement);
    let latest;
    let date = -1;
    for (const item of reports) {
      const last = V.crime.events[item.key]?.at(-1);
      if (last && last.date >= date && !told.some(entry => entry.id === item.key)) {
        latest = item;
        date = last.date;
      }
    }
    return latest;
  }

  public get pending() {
    const grant = this.street.core.npc.memory('Grant');
    const last = grant.recall(statement);
    if (!last || grant.recall(finding)?.id === last.id) return;
    const report = reports.find(item => item.key === last.id)!;
    const ready = last.at < new DateTime(Time.year, Time.month, Time.monthDay, 0, 0).timeStamp;
    return { ...report, signed: last.data, ready };
  }

  public get referral(): string | undefined {
    const grant = this.street.core.npc.memory('Grant');
    if (grant.recent(finding, 3 * TimeConstants.secondsPerDay)) return grant.recall(finding)?.data as string | undefined;
  }

  public tell(key: string, signed: boolean): void {
    const street = this.street;
    const minutes = signed ? 10 : 5;
    if (
      V.passage !== 'Deadwood Reblooms Street Statement' ||
      !street.available ||
      !street.grant ||
      !street.cooperating ||
      street.wanted ||
      this.pending ||
      this.latest?.key !== key ||
      !Time.betweenHours(8, 17, minutes)
    )
      return;
    if (street.core.npc.memory('Grant').record(statement, signed, key)) street.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes}>>`);
  }

  public close(): void {
    const street = this.street;
    const item = this.pending;
    if (!item?.ready || V.passage !== 'Deadwood Reblooms Street Findings' || !street.available || !street.grant || !street.cooperating || street.wanted) return;
    if (street.core.npc.memory('Grant').record(finding, item.signed ? item.notice : undefined, item.key)) C.npc.Grant.love = Math.min(100, C.npc.Grant.love + (item.signed ? 2 : 1));
  }
}
