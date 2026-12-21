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
  function currentSkillValue(skill: string): number;
  function condomState(who: number | 'player'): 'none' | 'worn' | 'defective' | 'sabotaged';
  function npcHasStrapon(index: number): boolean;
  function playerHasStrapon(): boolean;
  function playerChastity(slot: 'penis' | 'vagina' | 'anus'): boolean;

  const ColourUtils: {
    interpolateColor(from: string, to: string, factor: number): string;
  };

  const LZString: {
    compressToBase64(input: string): string;
    decompressFromBase64(input: string): string | null;
  };

  interface Window {
    ObservableValue: new (value: unknown) => unknown;
    isLoveInterest(name: string): boolean;
    isPossibleLoveInterest(name: string): boolean;
    isRobinTooHurtToSeePc(): boolean;
    isGwylanAbsent(): 'nobody' | 'absent' | false;
    Memories: { Gwylan: { has(key: string): boolean } };
    toggleClassDebug(selected: string, mode: string): void;
    researchEvents(filter: string): void;
    cacheDebugDiv(): void;
    patchDebugMenu(): void;
    getHalloweenCostume(): string;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly DeadwoodReblooms: DeadwoodReblooms;
    readonly MoreLoveInterestsAndNPCAvatars: MoreLoveInterestsAndNPCAvatars;
    readonly IncantationCheatCollection: IncantationCheatCollection;
    readonly CelestialAnomalies: CelestialAnomalies;
  }
}
