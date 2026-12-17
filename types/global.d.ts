import type DeadwoodReblooms from '../src/module/DeadwoodReblooms';

type DebugEvent = { link: [string, string]; widgets: string[] };

declare module 'twine-sugarcube/userdata' {
  interface SugarCubeSetupObject {
    debugMenu: {
      eventList: Record<string, DebugEvent[]>;
      cacheDebugDiv: { debugOverlay?: string };
    };
  }

  interface SugarCubeStoryVariables {
    DeadwoodReblooms: {
      active_tab: 'Hint' | 'Content';
      rand: DeadwoodReblooms['random']['state'];
    };
    debugMenu: [boolean, string, string];
    debug_favourite?: DebugEvent[];
  }
}

declare global {
  interface Window {
    toggleClassDebug(selected: string, mode: string): void;
    researchEvents(filter: string): void;
    cacheDebugDiv(): void;
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly DeadwoodReblooms: DeadwoodReblooms;
  }
}
