import source from '../../../assets/finance/banking.yaml';

type AdvanceOffer = { principal: number; repayment: number };

interface BankingTerms {
  accountTiers: Record<'current' | 'preferred' | 'premier', { days: number; balance: number; credit: number; loan: number; atm: number }>;
  merchants: { locations: string[]; sources: string[] };
  loanProducts: { days: number; weeklyRate: number }[];
  depositWeeklyRate: number;
  creditWeeklyRate: number;
  creditAdvancePercent: number;
  creditBillingDays: number;
  creditMinimumPercent: number;
  creditMinimumPennies: number;
  creditLatePennies: number;
  loanLatePennies: number;
  loanLatePercent: number;
  loanOverdueMultiplier: number;
  directorLoanDiscount: number;
  executiveFactoryLoanMultiplier: number;
  advance: { days: number; grace: number; bailey: AdvanceOffer; casino: AdvanceOffer };
}

export default maplebirch.yaml.load(source) as BankingTerms;
