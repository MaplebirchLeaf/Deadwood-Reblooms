import yaml from '@/assets/State/Finance.yaml';
import factoryYaml from '@/assets/State/Factory.yaml';
import { industry, mortgage } from './Rules';
import type { FinanceState } from '../Finance';
import type { FactoryState } from './Industry/Industry';

export const factory = { ...(maplebirch.yaml.load(factoryYaml) as Omit<FactoryState, 'site' | 'reserve'>), reserve: industry.reserve };
const defaults = maplebirch.yaml.load(yaml) as FinanceState;
const { casino, real_estate } = defaults;
real_estate.mortgage_term = mortgage.term_days;
defaults.industry.factories = industry.sites.map(({ id }) => ({ site: id, ...structuredClone(factory) }));
casino.blackjack.trick = structuredClone(casino.holdem.trick);
casino.three_card.trick = structuredClone(casino.holdem.trick);
export default defaults;
