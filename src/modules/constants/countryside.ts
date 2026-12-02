import Partnership, { type PartnershipState } from '../Finance/Partnership';
import Staff, { type OrchardStaffState } from '../Countryside/Orchard/Staff';
import Winery, { type WineryState } from '../Countryside/Orchard/Winery';
import { orchardSites, type OrchardSpecies, type OrchardFruit } from '../Countryside/Orchard/Species';

export type OrchardSite = keyof typeof orchardSites;
export type OrchardTool = 'plant' | 'water' | 'fertiliser' | 'harvest' | 'shovel';

export interface OrchardTree {
  species: OrchardSpecies;
  growth: number;
  moisture: number;
  fertiliser: number;
  harvests: number;
  /** 成熟后的结果进度。缺水或枝头已满时暂停，结出一批后归零。 */
  fruiting: number;
  /** 最多保留三批收成。果实种类在结果时确定，采收不会再改写。 */
  fruit: { type: OrchardFruit; amount: number }[];
}

export interface OrchardSoil {
  base_quality: number;
  quality: number;
}

export interface OrchardWorkerReport {
  day: number;
  watered: number;
  fertilised: number;
  no_fertiliser: boolean;
  kept: Partial<Record<OrchardFruit, number>>;
  irrigation: boolean;
  rain: boolean;
  off_season: boolean;
  left_fruit: boolean;
  delivered?: number;
  income?: number;
  renewal_failed?: boolean;
  interrupted?: boolean;
}

export interface OrchardReceipt {
  tool: OrchardTool;
  helped?: boolean;
  /** 开垦回执保存剩余工时，零表示这块土地刚刚整理完毕。 */
  clearing?: number;
  kept?: Partial<Record<OrchardFruit, number>>;
  donated?: number;
}

interface OrchardSale {
  day: number;
  source?: 'farm' | 'shop' | 'market' | 'haul';
  type: OrchardFruit;
  amount: number;
  income: number;
}

export interface OrchardContract {
  type: OrchardFruit;
  amount: number;
  price: number;
  bond: number;
  deadline: number;
  status: 'pending' | 'fulfilled' | 'failed';
  freight?: {
    vehicle: number;
    damaged: number;
    insured_losses: Record<number, number>;
    receipt?: { signed_at: number; payment: number; refund: number; payout: number; shown?: true };
  };
}

export interface OrchardState {
  partnership: PartnershipState;
  projects: { queue: { id: string; level: number }[]; paused: boolean; day: number };
  staff: OrchardStaffState;
  winery: WineryState;
  site: OrchardSite;
  tool: OrchardTool;
  selected: number;
  day: number;
  order: { type: 'lemon' | 'orange'; amount: number; price: number; deadline: number; status: 'pending' | 'fulfilled' | 'cancelled' | 'late' } | null;
  order_day: number;
  orders_completed: number;
  apricot_servings: number;
  apricot_credit: 'ask' | 'ready' | 'farm' | 'shop' | null;
  last_supply_day: number;
  farm_contract: OrchardContract | null;
  contract_day: number;
  contracts_completed: number;
  contract_result: boolean;
  restock_credit: number;
  regular_day: number;
  regular_visits: number;
  regular_favourite: OrchardFruit | null;
  alex_delivery_day: number;
  alex_talk_day: number;
  sales: OrchardSale[];
  reserve: Partial<Record<OrchardFruit, number>>;
  sold_day: number;
  sold_today: number;
  sales_income: number;
  worker_expenses: number;
  seed_expenses: number;
  haul_expenses: number;
  seed: OrchardSpecies;
  known: OrchardSpecies[];
  soil: Record<OrchardSite, OrchardSoil[]>;
  unlocked: Record<OrchardSite, boolean>;
  /** 各树位剩余开垦工时。零值的树位才可种植，铲树不会重置。 */
  clearing: Record<OrchardSite, number[]>;
  help_day: number;
  irrigation_since: number;
  worker: {
    hired: boolean;
    paid_from: number;
    paid_until: number;
    last_shift: number;
    pick: boolean;
    fertilise: boolean;
    auto_renew?: boolean;
    haul?: boolean;
    quit_day: number;
    quit_name: string;
  };
  temple: (OrchardTree | null)[];
  farm: (OrchardTree | null)[];
  shrine: (OrchardTree | null)[];
}

export type FruitOrder = NonNullable<OrchardState['order'] | OrchardState['farm_contract']>;

const orchard: OrchardState = {
  partnership: clone(Partnership.defaults),
  projects: { queue: [], paused: false, day: -1 },
  staff: clone(Staff.defaults),
  winery: clone(Winery.defaults),
  site: 'temple',
  tool: 'water',
  selected: 0,
  day: -1,
  order: null,
  order_day: -1,
  orders_completed: 0,
  apricot_servings: 0,
  apricot_credit: null,
  last_supply_day: -1,
  farm_contract: null,
  contract_day: -1,
  contracts_completed: 0,
  contract_result: false,
  restock_credit: 0,
  regular_day: -1,
  regular_visits: 0,
  regular_favourite: null,
  alex_delivery_day: -1,
  alex_talk_day: -1,
  sales: [],
  reserve: {},
  sold_day: -1,
  sold_today: 0,
  sales_income: 0,
  worker_expenses: 0,
  seed_expenses: 0,
  haul_expenses: 0,
  seed: 'apple',
  known: [],
  soil: { temple: [], farm: [], shrine: [] },
  unlocked: { temple: false, farm: false, shrine: false },
  clearing: { temple: [], farm: [], shrine: [] },
  help_day: -1,
  irrigation_since: -1,
  worker: { hired: false, paid_from: 0, paid_until: 0, last_shift: -1, pick: false, fertilise: false, quit_day: -1, quit_name: '' },
  temple: Array(orchardSites.temple.plots).fill(null),
  farm: Array(orchardSites.farm.plots).fill(null),
  shrine: Array(orchardSites.shrine.plots).fill(null)
};

export interface ApiaryHive {
  settled_at: number;
  ripe_at: number;
}

export interface ApiaryState {
  flowers: boolean;
  hives: ApiaryHive[];
}

export interface CountrysideState {
  orchard: OrchardState;
  apiary?: ApiaryState;
}

export const DEFAULT_COUNTRYSIDE_STATE: CountrysideState = { orchard };
