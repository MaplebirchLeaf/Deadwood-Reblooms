import type DeadwoodReblooms from '../src/module/DeadwoodReblooms';
import type MoreLoveInterestsAndNPCAvatars from '../src/module/MoreLoveInterestsAndNPCAvatars';
import type IncantationCheatCollection from '../src/module/IncantationCheatCollection';

type DebugEvent = { link: [string, string]; widgets: string[] };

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
    debugMenu: [boolean, string, string];
    debug_favourite?: DebugEvent[];
  }
}

declare global {
  function condomState(who: number | 'player'): 'none' | 'worn' | 'defective' | 'sabotaged';
  function npcHasStrapon(index: number): boolean;
  function playerHasStrapon(): boolean;
  function playerChastity(slot: 'penis' | 'vagina' | 'anus'): boolean;

  const LZString: {
    compressToBase64(input: string): string;
    decompressFromBase64(input: string): string | null;
  };

  interface Window {
    isLoveInterest(name: string): boolean;
    isPossibleLoveInterest(name: string): boolean;
    isRobinTooHurtToSeePc(): boolean;
    isGwylanAbsent(): 'nobody' | 'absent' | false;
    Memories: { Gwylan: { has(key: string): boolean } };
    toggleClassDebug(selected: string, mode: string): void;
    researchEvents(filter: string): void;
    cacheDebugDiv(): void;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly DeadwoodReblooms: DeadwoodReblooms;
    readonly MoreLoveInterestsAndNPCAvatars: MoreLoveInterestsAndNPCAvatars;
    readonly IncantationCheatCollection: IncantationCheatCollection;
  }
}
