// ./src/module/constants/deadwood-reblooms.ts

export const version = maplebirch.modUtils.getMod('deadwood-reblooms')!.version;

/** 本模组随机数发生器的存档状态，直接取自 maplebirch 的 rand 工具，避免手写重复结构。 */
type RandomState = ReturnType<typeof maplebirch.tool.rand.create>['state'];

// 模块本体 DeadwoodReblooms 的存档结构，对应 V.DeadwoodReblooms。
export interface DeadwoodRebloomsState {
  /** 最近一次展示吊坠及回应，供当天重绘与后续相处读取。 */
  locket: Record<string, { last_day: number; photo: string; familiar: boolean; choice: '' | 'affection' | 'explain' | 'reassure' | 'private' }>;
  daily: {
    whale: Partial<Record<'swim' | 'dive' | 'rest' | 'seconds', number>>;
    pregnancy: Record<string, string[]>;
    shrine: {
      flirt: boolean;
      bath_intrusion: '' | 'intruded' | 'apologised';
      wish: boolean;
      sneak: boolean;
      shopping: '' | 'basket' | 'biscuits';
    };
    swimming: { coached: boolean; requested: boolean };
  };
  /** 本模组自带的随机数发生器状态，用于替换原版 Math.random 的调用点。 */
  rand: RandomState;
  /** 贝利房租债务，单位便士。与房贷分开计息，由每周房租事件单独结算。 */
  bailey_rent_debt: number;
  /** 衣柜界面搜索框的内容，仅用于恢复上次输入的筛选词。 */
  wardrobe_search: string;
  /** 提示面板上次停留的标签页名称。 */
  active_tab: string;
}

export const defaults: DeadwoodRebloomsState = {
  locket: {},
  daily: {
    whale: {},
    pregnancy: {},
    shrine: { flirt: false, bath_intrusion: '', wish: false, sneak: false, shopping: '' },
    swimming: { coached: false, requested: false }
  },
  rand: {
    /** 尚未播种，首次取用随机数时才生成种子。 */
    seed: null,
    /** 已产出的随机数历史，供回退/前进按钮复用。 */
    history: [],
    /** 历史游标，读档后从该位置继续，保证同一种子结果可复现。 */
    index: 0
  },
  bailey_rent_debt: 0,
  wardrobe_search: '',
  active_tab: 'Hint'
};
