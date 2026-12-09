/** 本模组随机数发生器的存档状态，直接取自 maplebirch 的 rand 工具，避免手写重复结构。 */
type RandomState = ReturnType<typeof maplebirch.tool.rand.create>['state'];

// 模块本体 DeadwoodReblooms 的存档结构，对应 V.DeadwoodReblooms。
export interface DeadwoodRebloomsState {
  /** 最近一次展示吊坠及回应，供当天重绘与后续相处读取。 */
  locket: Record<string, { last_day: number; photo: string; familiar: boolean; choice: '' | 'affection' | 'explain' | 'reassure' | 'private' }>;
  daily: {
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
    eden: { range?: 'started' | 'done' };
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
  /** 本模组的玩法随机序列，随存档与历史节点保存。 */
  rand: RandomState;
  /** 贝利房租债务，单位便士。与房贷分开计息，由每周房租事件单独结算。 */
  bailey_rent_debt: number;
  /** 衣柜界面搜索框的内容，仅用于恢复上次输入的筛选词。 */
  wardrobe_search: string;
  /** 提示面板上次停留的标签页名称。 */
  active_tab: string;
}
