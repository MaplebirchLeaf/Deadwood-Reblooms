import type { PlayingCard } from '../src/modules/LifeSimulation/Casino/Blackjack';
import type { FinanceState } from '../src/modules/Finance';
import type { Security } from '../src/modules/Finance/Market/Securities';
import type { EquipmentState } from '../src/modules/Equipment';
import type { BirdTowerState } from '../src/modules/constants/bird-tower';
import type { CountrysideState } from '../src/modules/constants/countryside';
import type { DeadwoodRebloomsState } from '../src/modules/constants/deadwood-reblooms';
import type { MoreTransformationsState } from '../src/modules/constants/more-transformations';
import type { ResolveState } from '../src/modules/constants/resolve';
import type { RomanceState } from '../src/modules/constants/romance';
import type { TempleState } from '../src/modules/constants/temple';
import type { TransportState } from '../src/modules/Transport';

declare module 'twine-sugarcube' {
  interface SugarCubeSetupObject {
    DeadwoodReblooms?: {
      finance?: {
        securities?: readonly Security[];
      };
    };
  }
}

declare module 'twine-sugarcube/userdata' {
  interface SugarCubeStoryVariables {
    /** 鹰塔模块的存档字段。 */
    BirdTower: BirdTowerState;
    Countryside: CountrysideState;
    DeadwoodReblooms: DeadwoodRebloomsState;
    MoreTransformations: MoreTransformationsState;
    Resolve: ResolveState;
    Romance: RomanceState;
    Temple: TempleState;
    Finance: FinanceState;
    Equipment?: EquipmentState;
    Transport: TransportState;
    /** DoLX 原生咖啡馆工作记录，仅兼容层读取。 */
    robinCafe?: { weekShifts: number; rainDays: number; lastWage: number };
  }
}

declare global {
  interface TrinityTransformation {
    hooks: {
      change: { add(name: string, callback: (context: { readonly name: string; change: number }) => void): boolean };
      divine: { add(name: string, callback: (context: { widget?: [string, number] }) => void, order?: number): boolean };
    };
  }

  interface Array<T> {
    either(weights?: readonly number[], allowNull?: boolean): T | null | undefined;
  }

  interface ReadonlyArray<T> {
    either(weights?: readonly number[], allowNull?: boolean): T | null | undefined;
  }

  const Links: { enabled: boolean };

  interface Window {
    edenFreedomStatus(): -1 | 0 | 1 | 2;
    Transformations: { readonly defaults: { readonly demon: { readonly colour: { h: number; s: number; l: number } } } };
    crimeSumCurrent(): number;
    settingValueNameFromValue?: (name: string, value: unknown) => unknown;
    sexShopOnBuyClick(index: number, inSexShop?: boolean, colour?: string, costsMoney?: boolean): void;
    deck(): PlayingCard[];
    shuffle<T>(items: T[]): T[];
    formatMoney(amount: number): string;
    printTime(minutes: number, numbersOnly?: boolean): string;
    statChange: {
      money(amount: number, source?: string, options?: { recordOnly?: boolean }): void;
      stress(amount: number, multiplierOverride?: number): void;
    };
    isLoveInterest(name: string): boolean;
    isPossibleLoveInterest(name: string): boolean;
    statusCheck(name: string): (typeof C.npc)[string] | undefined;
    getSpecialSets(filter: (set: { shop: string[] }) => boolean): string[];
    getRobinLocation(): string | undefined;
    // DoLX 原生摊位结算接口，仅在检测到该分支后调用。
    ensureRobinStand(): { selfSufficient: number; fellBehind: number; owed: number; missedWeeks: number; lastIncome: number };
    robinStandRent(): number;
    robinStandBaseIncome(): number;
    robinStandWeatherModifier(): number;
    robinCafeStandModifier?(): number;
    robinCafeShiftWage?(): number;
    getKylarLocation(): { area: string; state: string };
    averyMansionScore?: () => number;
    mapMove: ((destination: string) => void) & { deadwoodPublicWalk?: boolean };
    LZString: {
      compressToBase64(input: string): string;
      decompressFromBase64(input: string): string | null;
    };
    saveAs(blob: Blob, filename: string): void;
    breakableSoftBinding(): boolean;
    pcAreArmsBound(arm?: 'any' | 'both'): boolean;
    resetClothingState(slot: string): void;
    isPregnancyEnding(): boolean | null;
    npcBellyVisible(name: string): boolean;
    knowsPregnancy(pregnancyId: number, who: string): boolean;
    canStartFishing(): boolean;
    resetFishingCatchState(): void;
    fishingMinigameEnd(): void;
    fishingLocationDisplayName(location: string): string;
    playerChastity(slots?: string | readonly string[], inAllSlots?: boolean): boolean;
    playerPenisSize(): number;
    npcHasStrapon(index?: number): boolean;
    beastSexEnabledForType(type: string, beastAlreadyGeneratedAsMonster: boolean): boolean;
    isBestialityOnForAnyCreature(): boolean;
    resolveIfNamedBeastIsMonster(beast: 'blackwolf' | 'greathawk' | 'nightmonster'): boolean;
    hasSexStat(input: string, required: number, modifiers?: boolean): boolean;
    wearingSchoolOutfit?: () => boolean;
    isCrossdressing?: () => boolean;
    Furniture: {
      get(id: string, onlySetup: true): { name: string; nameCap: string; cost: number; type: string[]; iconFile: string } | null;
      setPrice(pounds: number): number;
    };
    currentSkillValue(skill: string, disableModifiers?: number): number;
    Renderer: { CanvasModels: Record<'main' | 'combatMainPc', { layers: CanvasLayerMap }> };
    CombatRenderer: {
      indices: { xrayPenetrator2: number; xrayCondom2: number };
      getCondomOptions(condom: unknown): { colour: unknown };
    };
    NpcCombatMapper: { getNpcPenetratorFilter(npc: unknown): unknown };
    XrayCombatMapper: { mapXrayPlayerPenis(options: unknown, penetrator: unknown): void };
    sydneySchedule?: () => void;
    childAgeOf(child: { bornDate?: number }): number;
  }

  function wearingCondom(who: number | 'player'): boolean;
  function playerIsPregnant(): boolean;
  function playerAwareTheyArePregnant(): boolean;
  function currentSkillValue(skill: string, disableModifiers: number): number;
  function playerHasStrapon(): boolean;
  const Renderer: { CanvasModels: { main: any }; [key: string]: any };
  function isPartEnabled(type: string): boolean;
  function playerNormalPregnancyType(): string;
  function isChimeraEnabled(type: string, part: string): boolean;
  function orphanagePlotsPlanted(): boolean;
  function orphanagePlotsWatered(): boolean;
  function wikifier(widget: string, ...args: any): DocumentFragment;
  const Weather: any;
  const ColourUtils: any;

  // 原版妊娠与育儿系统的全局函数与常量，鹰塔模块直接复用。
  interface VanillaChild {
    childId: number;
    species: string;
    features: Record<string, any>;
    development: Record<string, any> & { location?: string; activity?: string; trait?: string; stage?: string };
    bornDate?: number | null;
  }

  function getBornChildren(): VanillaChild[];
  function childIsBorn(child: VanillaChild): boolean;
  function pushPregnancyRecord(fields: Record<string, any>): number;
  function pushChildRecord(fields: Record<string, any>): number;
  function beginRearing(child: VanillaChild, location: string, birthLocation: string): void;
  function npcIsPregnant(npc: string): boolean;
  const TimeConstants: { secondsPerDay: number; secondsPerHour: number; secondsPerMinute: number; minutesPerHour: number };

  function lanSwitch(this: void, ...lanObj: any[]): string;
  function lanSwitch(this: MacroContext, ...lanObj: any[]): HTMLElement;
}
