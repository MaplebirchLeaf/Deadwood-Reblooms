import type { Fund } from './Community/Donations';
import homeSource from '@/assets/Finance/property/home.yaml';
import type { FurnitureRoom, Room } from './Property/Furniture';
import type { Activity } from './Property/Life';
import donationsSource from '@/assets/Finance/community/donations.yaml';
import orphanageSource from '@/assets/Finance/community/orphanage.yaml';
import companySource from '@/assets/Finance/company.yaml';
import laboratorySource from '@/assets/Finance/industry/laboratory.yaml';
import industrySource from '@/assets/Finance/industry/rules.yaml';
import insuranceSource from '@/assets/Finance/insurance.yaml';
import eventsSource from '@/assets/Finance/market/company-events.yaml';
import newspaperSource from '@/assets/Finance/market/newspaper.yaml';
import marketSource from '@/assets/Finance/market/rules.yaml';
import tradingSource from '@/assets/Finance/market/trading.yaml';
import pressureSource from '@/assets/Finance/pressure.yaml';
import gardensSource from '@/assets/Finance/property/gardens.yaml';
import intimacySource from '@/assets/Finance/property/intimacy.yaml';
import mortgageSource from '@/assets/Finance/property/mortgage.yaml';
import paperhangingsSource from '@/assets/Finance/property/paperhangings.yaml';
import rentalsSource from '@/assets/Finance/property/rentals.yaml';
import salesSource from '@/assets/Finance/property/sales.yaml';
import staffSource from '@/assets/Finance/property/staff.yaml';

export const donations = maplebirch.yaml.load(donationsSource) as {
  named_minimum: number;
  reputation: Record<'step' | 'points' | 'help' | 'followed', number>;
  desk: { opens: number; closes: number };
  skill_minimum: number;
  kitchen: Record<'opens' | 'closes' | 'tables' | 'steps', number>;
  treatment: { fee: number; discount: number };
  projects: Record<Fund, { icon: string; goal: number; days: number; npc: string; opens: number; closes: number }>;
};

export const orphanage = maplebirch.yaml.load(orphanageSource) as { minimum_buyout: number; rent_weeks: number };

export const company = maplebirch.yaml.load(companySource) as {
  ascension: { stress_per_hour: number; fatigue_per_hour: number };
  staff: { accountant: { weekly_wage: number }; sales: { weekly_wage: number } };
  listing: { symbol: string } & Record<
    | 'fee'
    | 'initial_price'
    | 'founder_shares'
    | 'fund_shares'
    | 'trust_shares'
    | 'float_shares'
    | 'volatility'
    | 'meeting_interval'
    | 'dividend_reserve_days'
    | 'paid_per_site'
    | 'asset_rate'
    | 'profit_weeks',
    number
  >;
  supply_programme: { interval: number; delivery_days: number; projects: Array<{ id: string; customer: string; batches: Record<'packaging' | 'crates' | 'metalwork', number> }> };
  governance: { tower_stages: Array<Record<'stage' | 'limit' | 'budget' | 'points', number>> } & Record<
    | 'rush_rate'
    | 'meeting_share'
    | 'board_share'
    | 'meeting_interval'
    | 'placement_premium'
    | 'placement_limit'
    | 'transfer_premium'
    | 'transfer_block'
    | 'offer_days'
    | 'retained_rate'
    | 'supply_expansion_multiplier'
    | 'supply_reserve_advance',
    number
  >;
} & Record<
  | 'registration_fee'
  | 'office_deposit'
  | 'weekly_rent'
  | 'batches'
  | 'delivery_days'
  | 'advance_rate'
  | 'partner_advance_rate'
  | 'credit_premium'
  | 'credit_days'
  | 'reminder_days'
  | 'settlement_rate'
  | 'order_cooldown'
  | 'guaranteed_batches'
  | 'guaranteed_advance'
  | 'credit_limit'
  | 'partner_contracts'
  | 'volume_multiplier'
  | 'price_multiplier'
  | 'sales_cooldown',
  number
>;

export const laboratory = maplebirch.yaml.load(laboratorySource) as Record<
  | 'installation'
  | 'technician_fee'
  | 'technician_wage'
  | 'maximum_batch'
  | 'shelf_days'
  | 'flower_input'
  | 'phial_yield'
  | 'flower_yield'
  | 'phial_cost'
  | 'flower_cost'
  | 'bulk_discount'
  | 'maximum_discount'
  | 'inspection_fee'
  | 'harper_fee'
  | 'harper_weekly'
  | 'harper_days'
  | 'harper_capacity'
  | 'harper_failure'
  | 'harper_yield'
  | 'pressure_days'
  | 'compound_price'
  | 'shop_price'
  | 'broker_min'
  | 'broker_max'
  | 'harper_order'
  | 'pressure_threshold',
  number
>;

export const industry = maplebirch.yaml.load(industrySource) as {
  lease: { deposit: number; commission: number };
  purchase: Record<'old' | 'new' | 'old_days' | 'new_days' | 'old_arrears', number>;
  products: Array<{ id: string; name: string; materials: number; price: number; local_price: number; customers: Array<string>; seasons: Array<number> }>;
  sites: Array<Record<'id' | 'multiplier' | 'workers', number> & Record<'name' | 'programme_line' | 'icon', string>>;
  risks: Record<
    'repair_science' | 'parts_rate' | 'machine' | 'injury' | 'pressure_chance' | 'protection' | 'damage' | 'haul_fee' | 'cooldown' | 'resale' | 'cancellation' | 'guarded_pressure_chance',
    number
  >;
} & Record<
  | 'new_event_chance'
  | 'reserve_batches'
  | 'repeat_after'
  | 'repeat_rate'
  | 'wage'
  | 'shift_pay'
  | 'shift_bonus'
  | 'overhead'
  | 'manager_wage'
  | 'manager_fee'
  | 'maximum_lines'
  | 'expansion_cost'
  | 'line_cost'
  | 'reserve'
  | 'event_chance'
  | 'rush_event_chance'
  | 'security_fee',
  number
>;

export const insurance = maplebirch.yaml.load(insuranceSource) as {
  products: Record<'medical' | 'rental' | 'factory', { percent: number; limit: number }> & {
    medical: { premium: number };
    rental: { premium_rate: number };
    factory: { premium: number };
  };
} & Record<'waiting_days' | 'term_days' | 'report_days' | 'renewal_days', number>;

export const events = maplebirch.yaml.load(eventsSource) as {
  native: Array<{ threshold: number; moves: Partial<Record<string, number>> } & Record<'id' | 'signal' | 'symbol', string>>;
  linked: Array<{ threshold: number; moves: Partial<Record<string, number>> } & Record<'id' | 'module' | 'signal' | 'symbol', string>>;
  supplies: {
    street: { targets: Record<string, string>; milestones: Array<number>; move: number };
    factory: { default_move: number; move: number; targets: Record<string, string>; milestones: Array<number> };
  };
  companies: Record<string, Array<{ id: string; move: Array<number> }>>;
};

export const newspaper = maplebirch.yaml.load(newspaperSource) as Record<'price' | 'street_chance' | 'street_start_hour' | 'street_end_hour' | 'reading_minutes', number>;

export const market = maplebirch.yaml.load(marketSource) as { capital_moves: Record<'share_issue' | 'share_buyback' | 'share_release' | 'share_lockup', number> } & Record<
  | 'volatility_basis_points'
  | 'growth_basis_points'
  | 'shock_chance'
  | 'shock_min_percent'
  | 'shock_max_percent'
  | 'extreme_chance'
  | 'extreme_min_percent'
  | 'extreme_max_percent'
  | 'business_chance'
  | 'capital_chance'
  | 'capital_min_percent'
  | 'capital_max_percent'
  | 'investigation_percent',
  number
>;

export const trading = maplebirch.yaml.load(tradingSource) as {
  orders: { sessions: number; limit: number; history: number };
  executive_block: { threshold: number; discount: number };
  stock_leverage: Array<number>;
  futures_leverage: Array<number>;
} & Record<
  | 'fee_rate'
  | 'minimum_fee'
  | 'futures_days'
  | 'borrow_weekly_rate'
  | 'short_weekly_rate'
  | 'short_days'
  | 'maintenance_ratio'
  | 'history_limit'
  | 'collection_days'
  | 'maximum_position_value'
  | 'maximum_positions',
  number
>;

export const pressure = maplebirch.yaml.load(pressureSource) as {
  underworld: { jobs: { crate: { pay: number; heat: number }; dock: { pay: number; heat: number } } } & Record<
    'daily_cooling' | 'accounting_fee_percent' | 'accounting_cap' | 'accounting_heat' | 'raid_heat' | 'raid_cooldown' | 'ledger_skill' | 'mickey_fee' | 'avery_favour' | 'fine' | 'stop_days',
    number
  >;
  politics: { rural: Record<'remy_advance' | 'detour_cost' | 'bond' | 'days', number> } & Record<'contribution' | 'negotiated_contribution' | 'negotiation_skill' | 'collection_days', number>;
  scandal: Record<
    | 'cooldown_days'
    | 'public_fame'
    | 'minimum_fee'
    | 'maximum_fee'
    | 'asset_percent'
    | 'repeat_percent'
    | 'street_percent'
    | 'street_heat'
    | 'landry_favour'
    | 'fame_loss'
    | 'market_loss'
    | 'school_trust_loss',
    number
  >;
};

export const gardens = maplebirch.yaml.load(gardensSource) as {
  domus: { size: string; trees: { plots: number; initial_trees: string[] } } & Record<'plots' | 'quality' | 'berries', number>;
  high: { plots: number; quality: number; size: string };
  cliff: { plots: number; quality: number; size: string };
  penthouse: { size: string } & Record<'plots' | 'quality' | 'berries', number>;
  sluice: { size: string; trees: { plots: number; initial_trees: Array<string> }; description: { EN: string; CN: string } } & Record<'plots' | 'quality' | 'berries', number>;
  danube: { size: string; trees: { plots: number; initial_trees: Array<string> }; description: { EN: string; CN: string } } & Record<'plots' | 'quality' | 'berries', number>;
  lakeside: {
    size: string;
    trees: { plots: number; initial_trees: Array<string> };
    mushrooms: boolean;
    greenhouse: { plots: number; winter_yield_season: string };
    description: { EN: string; CN: string };
  } & Record<'plots' | 'quality' | 'berries', number>;
};

export const intimacy = maplebirch.yaml.load(intimacySource) as Record<'bedroom' | 'pool' | 'bath' | 'cinema', { passage: string; return_label: Array<string>; exit_label: Array<string> }>;

export const mortgage = maplebirch.yaml.load(mortgageSource) as { rates: Array<{ days: number; weekly_rate: number }> } & Record<
  | 'term_days'
  | 'down_payment_percent'
  | 'closing_fee_percent'
  | 'payment_reserve_weeks'
  | 'payment_reserve_percent'
  | 'collateral_percent'
  | 'late_fee_pennies'
  | 'freeze_after_notice_days'
  | 'auction_after_freeze_days'
  | 'fight_extension_days'
  | 'freeze_fee_pennies'
  | 'foreclosure_auction_percent',
  number
>;

export const paperhangings = maplebirch.yaml.load(paperhangingsSource) as { poster: Record<string, { EN: string; CN: string }>; wallpaper: Record<string, { EN: string; CN: string }> };

export const rentals = maplebirch.yaml.load(rentalsSource) as Record<
  | 'weekly_maintenance_percent'
  | 'minimum_condition'
  | 'condition_loss_per_week'
  | 'renovation_rent_bonus_percent'
  | 'renovation_cost_percent'
  | 'max_renovation_level'
  | 'repair_cost_per_condition_percent'
  | 'vacancy_days'
  | 'issue_chance'
  | 'leak_rent_multiplier'
  | 'repair_price_rate'
  | 'arrears_negotiation_rate'
  | 'neglected_condition_loss'
  | 'management_fee_rate'
  | 'management_minimum_pennies'
  | 'repair_condition',
  number
>;

export const sales = maplebirch.yaml.load(salesSource) as { auction_days: number; auction_percent: number };

export const staff = maplebirch.yaml.load(staffSource) as Record<
  'housekeeper' | 'gardener' | 'cook' | 'steward' | 'guard',
  { name: { EN: string; CN: string }; description: { EN: string; CN: string }; weekly_wage: number; shifts: Array<Array<number>>; icon: string }
>;

export const home = maplebirch.yaml.load(homeSource) as {
  rooms: Record<FurnitureRoom, Room>;
  minutes: Record<Activity, number>;
  resident_minutes: Record<'daily' | 'kiss' | 'stash' | 'tease' | 'expose', number>;
  wines: { key: string; name: [string, string]; drunk: number }[];
};
