import birdTower from '@/assets/state/bird-tower.yaml';
import breakthroughs from '@/assets/state/breakthroughs.yaml';
import celestialAnomalies from '@/assets/state/celestial-anomalies.yaml';
import countrysideSource from '@/assets/state/countryside.yaml';
import deadwoodReblooms from '@/assets/state/deadwood-reblooms.yaml';
import equipment from '@/assets/state/equipment.yaml';
import factorySource from '@/assets/state/factory.yaml';
import financeSource from '@/assets/state/finance.yaml';
import lifeSimulationSource from '@/assets/state/life-simulation.yaml';
import moreTransformations from '@/assets/state/more-transformations.yaml';
import resolve from '@/assets/state/resolve.yaml';
import romanceSource from '@/assets/state/romance.yaml';
import streetLifeSource from '@/assets/state/street-life.yaml';
import temple from '@/assets/state/temple.yaml';
import transport from '@/assets/state/transport.yaml';
import industry from '../assets/finance/industry/rules.json';
import mortgage from '../assets/finance/property/mortgage.json';
import { orchard_sites } from './Countryside/Orchard/Species';
import Gardens from './Finance/Property/Gardens';
import type { BirdTowerState } from './constants/bird-tower';
import type { BreakthroughsState } from './constants/breakthroughs';
import type { CelestialAnomaliesState } from './constants/celestial-anomalies';
import type { BerryBedState, BerryState, CountrysideState, OrchardSite, OrchardSoil, OrchardState } from './constants/countryside';
import type { DeadwoodRebloomsState } from './constants/deadwood-reblooms';
import type { EquipmentState } from './Equipment';
import type { FinanceState } from './Finance';
import type { FactoryState } from './Finance/Industry/Industry';
import type { LifeSimulationState } from './constants/life-simulation';
import type { MoreTransformationsState } from './constants/more-transformations';
import type { ResolveState } from './constants/resolve';
import type { RomanceState } from './constants/romance';
import type { StreetLifeState } from './StreetLife';
import type { PubCardsState } from './StreetLife/SmugglerCards';
import type { TempleState } from './constants/temple';
import type { TransportState } from './Transport';

type WithoutGenerated<State, Paths extends string> = [Paths] extends [never]
  ? State
  : {
      [Key in keyof State as Key extends Paths ? never : Key]: Key extends string ? WithoutGenerated<State[Key], Paths extends `${Key}.${infer Rest}` ? Rest : never> : State[Key];
    };

export type StateTemplateInputs = {
  'bird-tower': BirdTowerState;
  breakthroughs: BreakthroughsState;
  'celestial-anomalies': CelestialAnomaliesState;
  countryside: WithoutGenerated<CountrysideState, `orchard.${OrchardSite | 'soil' | 'unlocked' | 'clearing'}` | 'berries.gardens'>;
  'deadwood-reblooms': DeadwoodRebloomsState;
  equipment: EquipmentState;
  factory: Omit<FactoryState, 'site' | 'reserve'>;
  finance: WithoutGenerated<FinanceState, 'real_estate.mortgage_term' | 'industry.factories' | 'company.avery.cards.table'>;
  'life-simulation': WithoutGenerated<LifeSimulationState, 'casino.watch' | 'casino.blackjack.trick' | 'casino.three_card.trick'>;
  'more-transformations': MoreTransformationsState;
  resolve: ResolveState;
  romance: WithoutGenerated<RomanceState, 'robin.investment'>;
  'street-life': WithoutGenerated<StreetLifeState, 'smuggler_pub.cards.blackjack' | 'smuggler_pub.cards.holdem'> & {
    smuggler_pub: {
      cards: {
        blackjack: Pick<PubCardsState['blackjack'], 'venue' | 'bet' | 'return_passage'>;
        holdem: Pick<PubCardsState['holdem'], 'buy_in' | 'table_size'>;
      };
    };
  };
  temple: TempleState;
  transport: TransportState;
};

const sources = {
  'bird-tower': birdTower,
  breakthroughs,
  'celestial-anomalies': celestialAnomalies,
  countryside: countrysideSource,
  'deadwood-reblooms': deadwoodReblooms,
  equipment,
  factory: factorySource,
  finance: financeSource,
  'life-simulation': lifeSimulationSource,
  'more-transformations': moreTransformations,
  resolve,
  romance: romanceSource,
  'street-life': streetLifeSource,
  temple,
  transport
} satisfies Record<keyof StateTemplateInputs, string>;

function load<Key extends keyof StateTemplateInputs>(key: Key): StateTemplateInputs[Key] {
  return maplebirch.yaml.load(sources[key]) as StateTemplateInputs[Key];
}

export const factory = { ...load('factory'), reserve: industry.reserve };

const countryside = load('countryside');
const sites = Object.entries(orchard_sites);
const plots = Object.fromEntries(sites.map(([site, { plots }]) => [site, Array.from({ length: plots }, () => null)])) as Record<OrchardSite, null[]>;
const orchard = {
  ...countryside.orchard,
  ...plots,
  soil: Object.fromEntries<OrchardSoil[]>(sites.map(([site]) => [site, []])) as OrchardState['soil'],
  unlocked: Object.fromEntries(sites.map(([site]) => [site, false])) as OrchardState['unlocked'],
  clearing: Object.fromEntries<number[]>(sites.map(([site]) => [site, []])) as OrchardState['clearing']
};
const gardens = Object.fromEntries<BerryBedState>(
  Object.entries(Gardens.berries).map(([site, { plots }]) => [site, { day: -1, selected: 0, cleared: Array.from({ length: plots }, (_, index) => index), plots: Array<null>(plots).fill(null) }])
) as BerryState['gardens'];

const lifeSimulation = load('life-simulation');
const casino: LifeSimulationState['casino'] = {
  ...lifeSimulation.casino,
  blackjack: { ...lifeSimulation.casino.blackjack, trick: structuredClone(lifeSimulation.casino.holdem.trick) },
  three_card: { ...lifeSimulation.casino.three_card, trick: structuredClone(lifeSimulation.casino.holdem.trick) },
  watch: structuredClone(lifeSimulation.casino.holdem)
};

const finance = load('finance');
const { avery } = finance.company;
const romance = load('romance');
const streetLife = load('street-life');
const { cards } = streetLife.smuggler_pub;

const templates = {
  BirdTower: load('bird-tower'),
  Breakthroughs: load('breakthroughs'),
  CelestialAnomalies: load('celestial-anomalies'),
  Countryside: { ...countryside, orchard, berries: { ...countryside.berries, gardens } } satisfies CountrysideState,
  DeadwoodReblooms: load('deadwood-reblooms'),
  Equipment: load('equipment'),
  Finance: {
    ...finance,
    real_estate: { ...finance.real_estate, mortgage_term: mortgage.term_days },
    industry: { ...finance.industry, factories: industry.sites.map(({ id }) => ({ site: id, ...structuredClone(factory) })) },
    company: {
      ...finance.company,
      avery: { ...avery, cards: { ...avery.cards, table: structuredClone(casino.holdem) } }
    }
  } satisfies FinanceState,
  LifeSimulation: { ...lifeSimulation, casino } satisfies LifeSimulationState,
  MoreTransformations: load('more-transformations'),
  Resolve: load('resolve'),
  Romance: { ...romance, robin: { ...romance.robin, investment: structuredClone(countryside.orchard.partnership) } } satisfies RomanceState,
  StreetLife: {
    ...streetLife,
    smuggler_pub: {
      ...streetLife.smuggler_pub,
      cards: {
        ...cards,
        blackjack: { ...structuredClone(casino.blackjack), ...cards.blackjack },
        holdem: { ...structuredClone(casino.holdem), ...cards.holdem }
      }
    }
  } satisfies StreetLifeState,
  Temple: load('temple'),
  Transport: load('transport')
};

export default templates;
