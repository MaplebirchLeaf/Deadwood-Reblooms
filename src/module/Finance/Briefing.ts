import type Finance from '../Finance';
import Industry from './Industry/Industry';

export default class Briefing {
  public constructor(private readonly finance: Finance) {}

  public get current() {
    if (!V.Finance) return;
    const { company, industry, realEstate } = this.finance;
    const { bank, collection } = V.Finance;
    const day = Math.floor(Time.days);
    const factories = industry.owned.flatMap(factory => {
      const arrears = factory.wage_arrears + factory.overhead_arrears;
      const stopped = !!factory.order && Industry.capacity(factory) === 0;
      const issue = factory.issue?.type;
      const invoice = [factory.report, ...(factory.reports ?? [])].find(report => report && !report.seen && ['default', 'overdue'].includes(report.event));
      return arrears || stopped || issue || invoice ? [{ site: industry.terms.sites[factory.site], arrears, stopped, issue, invoice }] : [];
    });
    const programme = V.Finance.company.operations.programme;
    const deadline = programme?.legs.some(leg => leg.stage === 'production') && programme.deadline - day <= 2 ? programme.deadline : null;
    const properties = realEstate.properties.flatMap(property => {
      if (!realEstate.canVisit(property.id)) return [];
      const staff = V.Finance.real_estate.management[property.id]?.staff;
      if (!staff) return [];
      const missed = realEstate.staff.roles.filter(role => staff.contracts[role]?.employed && staff.contracts[role]!.paid_until <= day);
      const left = staff.report && day >= staff.report.day && day - staff.report.day < 7 ? staff.report.left.filter(role => !staff.contracts[role]?.employed) : [];
      return missed.length || left.length ? [{ property, missed, left }] : [];
    });
    const office = V.Finance.company.rent_arrears + company.staff.arrears;
    const bankOverdue = bank.loan_missed_payments > 0 || bank.credit_missed_payments > 0 || (realEstate.mortgage.current?.arrears ?? 0) > 0;
    const dividend = V.Finance.company.board.distribution.last_payment;
    const payout = dividend && day >= dividend.day && day - dividend.day < 7 ? dividend : null;
    const count = factories.length + properties.length + Number(deadline !== null) + Number(office > 0) + Number(bankOverdue || collection.amount > 0) + Number(!!payout);
    return { count, factories, properties, deadline, office, bankOverdue, collection: collection.amount, payout };
  }
}
