import source from '../../../assets/Finance/banking.yaml';

type AdvanceOffer = { principal: number; repayment: number };

interface BankingTerms {
  account_tiers: Record<'current' | 'preferred' | 'premier' | 'private', { days: number; balance: number; credit: number; loan: number; atm: number }>;
  merchants: { locations: string[]; sources: string[] };
  loan_products: { days: number; weekly_rate: number }[];
  deposit_weekly_rate: number;
  credit_weekly_rate: number;
  credit_advance_percent: number;
  credit_billing_days: number;
  credit_minimum_percent: number;
  credit_minimum_pennies: number;
  credit_late_pennies: number;
  loan_late_pennies: number;
  loan_late_percent: number;
  loan_overdue_multiplier: number;
  director_loan_discount: number;
  executive_factory_loan_multiplier: number;
  advance: { days: number; grace: number; bailey: AdvanceOffer; casino: AdvanceOffer };
}

export default maplebirch.yaml.load(source) as BankingTerms;
