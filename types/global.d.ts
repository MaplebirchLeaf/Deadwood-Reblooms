import type { ResolveState } from '../src/module/Resolve';
import type { StreetLifeState } from '../src/module/StreetLife';
import type { TransportState } from '../src/module/Transport';
import type { BirdTowerState } from '../src/module/BirdTower';
import type { HandItem, HandSlot } from '../src/module/Equipment/Hands';
import type { CarryState } from '../src/module/Equipment/Carry';
import type { CountrysideState } from '../src/module/Countryside';
import type { KylarState } from '../src/module/Romance/Kylar';
import type { WhitneyState } from '../src/module/Romance/Whitney';
import type { RobinState } from '../src/module/Romance/Robin';
import type { SydneyState } from '../src/module/Romance/Sydney';
import type { LifeSimulationState } from '../src/module/LifeSimulation';
import type { TempleState } from '../src/module/Temple';
import type { MoreTransformationsState } from '../src/module/MoreTransformations';
import type { default as Finance, FinanceState } from '../src/module/Finance';
import type { PlayingCard } from '../src/module/Finance/Casino/Blackjack';
import type { default as Breakthroughs, Attribute, Trait } from '../src/module/Breakthroughs';
import type { NPCDoublePenetrationData } from '../src/module/Breakthroughs/Promiscuity/NPCDoublePenetration';
import type DeadwoodReblooms from '../src/module/DeadwoodReblooms';
import type MoreLoveInterestsAndNPCAvatars from '../src/module/MoreLoveInterestsAndNPCAvatars';
import type IncantationCheatCollection from '../src/module/IncantationCheatCollection';
import type CelestialAnomalies from '../src/module/CelestialAnomalies';
import type { SolarEclipseStored } from '../src/module/CelestialAnomalies/SolarEclipse';
import type { MeteorShowerStored } from '../src/module/CelestialAnomalies/MeteorShower';

type DebugEvent = { link: [string, string]; widgets: string[] };
type SkyWindow = { start: number; end: number };

declare module 'twine-sugarcube/userdata' {
  interface SugarCubeSetupObject {
    debugMenu: {
      eventList: Record<string, DebugEvent[]>;
      cacheDebugDiv: { debugOverlay?: string };
    };
  }

  interface SugarCubeStoryVariables {
    Romance: { kylar: KylarState; whitney: WhitneyState; robin: RobinState; sydney: SydneyState; remy?: { romance: boolean; ended: boolean } };
    Finance: FinanceState;
    Countryside: CountrysideState;
    Equipment: CarryState;
    BirdTower: BirdTowerState;
    Transport: TransportState;
    StreetLife: StreetLifeState;
    Resolve: ResolveState;
    LifeSimulation: LifeSimulationState;
    Temple: TempleState;
    MoreTransformations: MoreTransformationsState;
    Breakthroughs: {
      attitudes: { iron_will: boolean; sadomasochist: boolean };
      orphan_events: {
        mirror_day: number;
        mirror_stage: number;
      };
      lock: Record<Attribute, boolean>;
      traits: Record<Trait, boolean>;
      trinity: {
        expunge_used: boolean;
        prayer: Record<'holy' | 'stone' | 'dark', boolean>;
        unlocked: boolean;
        contact: 'none' | 'held' | 'shaken' | 'success' | 'failure' | 'escape';
      };
      physique: { break_used: boolean };
      exhibitionism: { level_five: number };
      deviancy: {
        level_five: number;
        mirror: string;
        mirror_day: number;
        mirror_locations: Record<string, { north: number; east: number }>;
        mirrors: Record<string, boolean>;
      };
      promiscuity: {
        bottom_target: number | null;
        level_five: number;
        grip: Record<'left' | 'right', number | null>;
        double_penetration: NPCDoublePenetrationData | null;
        leg_lock: number[];
      };
      willpower: {
        pain_shield: {
          remaining: number;
          ready: boolean;
        };
      };
    };
    AMCTraits?: Partial<Record<Attribute, number>>;
    loveInterestList: string[];
    moreLoveInterest_message: boolean;
    DeadwoodReblooms: {
      active_tab: 'Hint' | 'Content';
      rand: DeadwoodReblooms['random']['state'];
    };
    CelestialAnomalies: {
      stored: {
        solar_eclipse: SolarEclipseStored[];
        meteor_shower: MeteorShowerStored[];
        rainbow: SkyWindow[];
        aurora: SkyWindow[];
      };
      rain: number | null;
    };
    debugMenu: [boolean, string, string];
    debug_favourite?: DebugEvent[];
  }
}

declare global {
  function isPartEnabled(type: string): boolean;
  function isTransformationPartEnabled(type: string, part: string): boolean;
  function playerNormalPregnancyType(): string | undefined;
  function isChimeraEnabled(type: string, part: string): boolean;
  function whitneyHasFriendsOver(): boolean;
  const TimeConstants: { secondsPerDay: number; secondsPerHour: number; secondsPerMinute: number; minutesPerHour: number };
  function orphanagePlotsPlanted(): boolean;
  function orphanagePlotsWatered(): boolean;
  function isInPark(name: string): boolean;
  function npcCanHunt(name: string): boolean;
  function isPregnancyEnding(): boolean;
  function numberOfEarSlime(ignoreHypnoticSilence?: boolean): number;
  function currentSkillValue(skill: string): number;
  function condomState(who: number | 'player'): 'none' | 'worn' | 'defective' | 'sabotaged';
  function npcHasStrapon(index: number): boolean;
  function playerHasStrapon(): boolean;
  function playerChastity(slot?: 'penis' | 'vagina' | 'anus'): boolean;

  const ColourUtils: {
    interpolateColor(from: string, to: string, factor: number): string;
    interpolateMultiple(colors: string[], factor: number): string;
  };

  const LZString: {
    compressToBase64(input: string): string;
    decompressFromBase64(input: string): string | null;
  };

  function playerIsPregnant(): boolean;
  function playerAwareTheyArePregnant(): boolean;
  function pcAreArmsBound(arm?: 'any' | 'both' | 'left' | 'right'): boolean;
  function wearingCondom(who: number | 'player'): boolean;
  interface CombatRenderer extends Readonly<Window['CombatRenderer']> {
    indices: { xrayPenetrator2: number; xrayCondom2: number };
  }

  interface Window {
    crimeSumCurrent(): number;
    gwylanStatusCheck(): void;
    playerOwnsFishingRod(): boolean;
    canStartFishing(): boolean;
    resetFishingCatchState(): void;
    fishingMinigameEnd(): void;
    fishingLocationDisplayName(location: string): string;
    debugDiscoverAllFishing(): void;
    baitShopOpen(): boolean;
    fishingChangeBaitFromDropdown(bait: string): void;
    onBaitLoss(): void;
    gwylanRequestMet(): boolean;
    resetClothingState(slot: string): void;
    clothesReturnLocation(item: HandItem): string;
    baileyConfiscationPool(): { clothing: { name: string }[] };
    baileyConfiscationApply(bundle: { items: { name: string }[] }): void;
    selectWardrobe(location?: string, type?: 'return'): Record<HandSlot, HandItem[]>;
    ingredientUsed(ingredient: string, recipe: string): string;
    isBestialityOnForAnyCreature(): boolean;
    npcIsPregnant(name: string): boolean;
    edenFreedomStatus(): -1 | 0 | 1 | 2;
    sexShopOnBuyClick(index: number, inSexShop?: boolean, colour?: string, costsMoney?: boolean): void;
    statusCheck(name: string): (typeof C.npc)[string] | undefined;
    averyMansionScore?: () => number;
    wearingSchoolOutfit?: () => boolean;
    Furniture: {
      get(id: string, onlySetup: true): { name: string; nameCap: string; cost: number; type: string[]; iconFile: string } | null;
      setPrice(pounds: number): number;
    };
    statChange: {
      pain(amount: number, modifier?: number): void;
      money(amount: number, source?: string, options?: { recordOnly?: boolean }): void;
      stress(amount: number, multiplierOverride?: number): void;
      tiredness(amount: number, source?: string): void;
    };

    deck(): PlayingCard[];
    formatMoney(amount: number): string;
    printTime(minutes: number, numbersOnly?: boolean): string;
    settingValueNameFromValue: (name: string, value: unknown) => unknown;
    mapMove(destination: string): void;
    breakableSoftBinding(): boolean;
    playerPenisSize(): number;
    beastSexEnabledForType(type: string, beastAlreadyGeneratedAsMonster: boolean): boolean;
    XrayCombatMapper: {
      mapXrayPlayerPenis(options: unknown, penetrator: unknown): void;
      mapXrayHumanPenis(
        npc: 'npc',
        slot: 'penis',
        options: { penis: { npc: number; doublePen: true }; filters: Record<string, unknown> }
      ): {
        penetratorSprite: string;
        size: number;
        npcStrapon?: boolean;
      };
    };
    ObservableValue: new (value: unknown) => unknown;
    isLoveInterest(name: string): boolean;
    isPossibleLoveInterest(name: string): boolean;
    isRobinTooHurtToSeePc(): boolean;
    isGwylanAbsent(): 'nobody' | 'absent' | false;
    Memories: Record<'Gwylan' | 'Harper' | 'River' | 'IvoryWraith', { has(key: string): boolean; add(key: string): void }>;
    toggleClassDebug(selected: string, mode: string): void;
    researchEvents(filter: string): void;
    cacheDebugDiv(): void;
    patchDebugMenu(): void;
    getHalloweenCostume(): string;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly Finance: Finance;
    readonly Breakthroughs: Breakthroughs;
    readonly DeadwoodReblooms: DeadwoodReblooms;
    readonly MoreLoveInterestsAndNPCAvatars: MoreLoveInterestsAndNPCAvatars;
    readonly IncantationCheatCollection: IncantationCheatCollection;
    readonly CelestialAnomalies: CelestialAnomalies;
  }
}
