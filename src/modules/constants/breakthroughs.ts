// ./src/modules/constants/breakthroughs.ts

import type { NPCDoublePenetrationData } from '../Breakthroughs/NPCDoublePenetration';

/** 六项可突破属性。锁与特质表都以此为准。 */
export type BreakthroughsAttribute = 'willpower' | 'physique' | 'beauty' | 'exhibitionism' | 'deviancy' | 'promiscuity';
/** 可解锁的特质：六项属性特质，外加全属性满值后的“全能”。 */
export type BreakthroughsTrait = BreakthroughsAttribute | 'incorrigible';

// 模块 Breakthroughs 的存档结构，对应 V.Breakthroughs。
export interface BreakthroughsState {
  attitudes: { iron_will: boolean; sadomasochist: boolean };
  /** 孤儿院事件进度，镜子检定按游戏日记录，不借用原版 daily。 */
  orphan_events: {
    mirror_day: number;
    mirror_done: boolean;
    mirror_stage: number;
  };
  /** 各属性的突破结算锁。为 true 表示该属性的突破已经结算过，不再重复触发。 */
  lock: Record<BreakthroughsAttribute, boolean>;
  /** 各属性特质是否已解锁，incorrigible 需六项属性全部满值后才置位。 */
  traits: Record<BreakthroughsTrait, boolean>;
  /** 神圣转化加成与祈祷室的异常接触。 */
  divine_transformations: {
    /** 转化赋予的额外美貌上限加成，参与 normalCeiling 计算。 */
    beauty_bonus: number;
    /** 本场遭遇是否已使用过“清除”。 */
    expunge_used: boolean;
    /** 已亲历过的三种原版祈祷室接触，挣脱也计入。 */
    prayer: Record<'holy' | 'stone' | 'dark', boolean>;
    /** 是否获得“三位一体”，允许神圣转化共存。 */
    trinity: boolean;
    /** 当前接触的结算状态，避免重绘结果时重复施加变化。 */
    contact: 'none' | 'pending' | 'success' | 'failure' | 'escape';
    /** 接触入口使用原版意志检定得到的结果。 */
    contact_held: boolean;
  };
  /** 体格相关的一次性事件标记。 */
  physique: {
    /** 本存档已用过一次"挣脱"，用后不再提供。 */
    break_used: boolean;
  };
  /** 露出癖相关的场景进度。 */
  exhibitionism: {
    /** 五级突破事件已完成，用于避免重复触发。 */
    level_five: number;
  };
  /** 异种癖相关进度与镜子出口坐标。 */
  deviancy: {
    /** 五级突破事件已完成。 */
    level_five: number;
    /** 本次爬镜的出发点类型，决定进入触手平原后返回哪里。 */
    mirror: string;
    /** 上次触发镜子事件的游戏日，防止同日重复。 */
    mirror_day: number;
    /** 选择"从房产镜子出去"时记录的目标房产 id。 */
    mirror_property: string | null;
    /** 各类镜面出口落在触手平原的随机坐标，键形如 'property:domus'。 */
    mirror_locations: Record<string, { north: number; east: number }>;
    /** 各处镜子是否已被发现，property 再按房产 id 细分。 */
    mirrors: {
      /** 孤儿院卧室的镜子。 */
      home: boolean;
      /** 各房产的镜子，按房产 id 记录。 */
      property: Record<string, boolean>;
      /** 农场的镜子。 */
      farm: boolean;
      /** 高塔的镜子。 */
      tower: boolean;
      /** 神殿宿舍的镜子。 */
      temple: boolean;
      /** 西里斯庄园的镜子。 */
      sirris: boolean;
      /** 凯拉尔庄园的镜子。 */
      kylar: boolean;
    };
  };
  /** 淫乱相关的场景进度。 */
  promiscuity: {
    /** 臀部引导动作的 NPC 目标，null 表示未占用。 */
    bottom_target: number | null;
    /** 五级突破事件已完成。 */
    level_five: number;
  };
  /** 手部抓握开关状态，null 表示尚未选择。 */
  hand_grip: {
    /** 左手是否启用抓握，null 为未设置。 */
    left: number | null;
    /** 右手是否启用抓握，null 为未设置。 */
    right: number | null;
  };
  /** 双人插入遭遇战的进行状态，不在遭遇战中时为 null。 */
  npc_double_penetration: NPCDoublePenetrationData | null;
  /** 意志特质的痛苦护盾。 */
  willpower: {
    /** 痛苦护盾的当前状态。 */
    pain_shield: {
      /** 护盾剩余量，归零后失效。 */
      remaining: number;
      /** 护盾是否已就绪可再次使用。 */
      ready: boolean;
    };
  };
}

export const DEFAULT_BREAKTHROUGHS_STATE: BreakthroughsState = {
  attitudes: { iron_will: true, sadomasochist: true },
  orphan_events: {
    mirror_day: -1,
    mirror_done: false,
    mirror_stage: 0
  },
  lock: {
    physique: false,
    willpower: false,
    beauty: false,
    promiscuity: false,
    exhibitionism: false,
    deviancy: false
  },
  traits: {
    willpower: false,
    physique: false,
    beauty: false,
    exhibitionism: false,
    deviancy: false,
    promiscuity: false,
    incorrigible: false
  },
  divine_transformations: {
    beauty_bonus: 0,
    expunge_used: false,
    prayer: { holy: false, stone: false, dark: false },
    trinity: false,
    contact: 'none',
    contact_held: false
  },
  physique: {
    break_used: false
  },
  exhibitionism: {
    level_five: 0
  },
  deviancy: {
    level_five: 0,
    mirror: '',
    mirror_day: -1,
    mirror_property: null,
    mirror_locations: {},
    mirrors: {
      home: false,
      property: {},
      farm: false,
      tower: false,
      temple: false,
      sirris: false,
      kylar: false
    }
  },
  promiscuity: {
    bottom_target: null,
    level_five: 0
  },
  hand_grip: {
    left: null,
    right: null
  },
  npc_double_penetration: null,
  willpower: {
    pain_shield: {
      remaining: 0,
      ready: true
    }
  }
};
