import type { PartnershipState } from '../Finance/Partnership';
import type { OrchardStaffState } from '../Countryside/Orchard/Staff';
import type { WineryState } from '../Countryside/Orchard/Winery';
import type { orchard_sites, OrchardSpecies, OrchardFruit } from '../Countryside/Orchard/Species';
import type berryConfig from '../../assets/countryside/berries.json';
import type { BerryGarden } from '../Finance/Property/Gardens';

export type OrchardSite = keyof typeof orchard_sites;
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

export interface OrchardState extends Record<OrchardSite, (OrchardTree | null)[]> {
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
}

export interface ApiaryHive {
  settled_at: number;
  ripe_at: number;
  harvested?: true;
}

export interface ApiaryState {
  flowers: boolean;
  hives: ApiaryHive[];
}

export interface CafeOrder {
  type: 'honey';
  amount: number;
  price: number;
  day: number;
  deadline: number;
  status: 'pending' | 'fulfilled';
}

export type SupplyOrder = NonNullable<OrchardState['order'] | OrchardState['farm_contract']> | CafeOrder;

export type Berry = keyof typeof berryConfig.crops;

export interface BedPlant<Crop extends string> {
  type: Crop;
  growth_left: number;
  water: number;
  ripe: number;
}

export interface BedState<Crop extends string> {
  day: number;
  plots: (BedPlant<Crop> | null)[];
}

export interface BerryBedState extends BedState<Berry> {
  selected: number;
  cleared: number[];
}

export interface BerryState extends BerryBedState {
  known: Berry[];
  crate: Partial<Record<Berry, number>>;
  gardens: Record<BerryGarden, BerryBedState>;
}

export interface MushroomState extends BedState<'mushroom'> {
  found: boolean;
  learned: boolean;
  eden: BedState<'mushroom'>;
  wolf: BedState<'mushroom'>;
  lakeside: BedState<'mushroom'>;
}

export interface CountrysideState {
  orchard: OrchardState;
  berries: BerryState;
  mushrooms: MushroomState;
  apiary?: ApiaryState;
  home_apiaries: Partial<Record<import('../Countryside/Apiary').ApiaryGarden, ApiaryState>>;
  cafe_order?: CafeOrder;
}
