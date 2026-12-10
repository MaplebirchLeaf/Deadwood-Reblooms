/** 本模组随机数发生器的存档状态，直接取自 maplebirch 的 rand 工具，避免手写重复结构。 */
type RandomState = ReturnType<typeof maplebirch.tool.rand.create>['state'];

// 模块本体 DeadwoodReblooms 的存档结构，对应 V.DeadwoodReblooms。
export interface DeadwoodRebloomsState {
  locket: Record<string, { last_day: number; photo: string; familiar: boolean; choice: '' | 'affection' | 'explain' | 'reassure' | 'private' }>;
  daily: {
    blackwolf: { daily?: 'patrol' | 'groom' };
    blueberries?: { amount: number; seeds: boolean };
    casino: {
      lounge_gossip?: 1;
      lounge_flirt?: 1;
      sic_bo_tell?: 'small' | 'big' | 'used';
      sic_bo_read?: 1;
      sic_bo_flirt?: 1;
      sic_bo_streak?: number;
      slot_streak?: number;
    };
    eden: { range?: 'started' | 'done'; evening?: 'stew' | 'patrol' };
    gwylan: { tea?: true };
    kylar: { study?: 'notes' | 'words' };
    mason: { talk?: boolean; kiss?: true; whisper?: true; expose?: true; hold?: true };
    robin: { bird_reaction?: boolean };
    sydney: { reactions: Partial<Record<'library' | 'temple' | 'dorm', boolean>> };
    whitney: { ball?: 'play' | 'score' };
    wren: { talk?: boolean; flirt?: 1; favour?: true; kiss?: true; lap?: true; expose?: true; rest?: true };
    whale: Partial<Record<'swim' | 'dive' | 'rest' | 'seconds', number>>;
    pregnancy: Record<string, string[]>;
    shrine: {
      flirt: boolean;
      bath_intrusion: '' | 'intruded' | 'apologised';
      wish: boolean;
      sneak: boolean;
      shopping: '' | 'basket' | 'biscuits';
    };
  };
  rand: RandomState;
  bailey_rent_debt: number;
  wardrobe_search: string;
  active_tab: string;
}
