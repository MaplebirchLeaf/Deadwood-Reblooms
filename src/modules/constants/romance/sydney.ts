export interface SydneyState {
  /** 本次告解遭遇的打断阶段。 */
  confession_intrusion: number;
  /*
   * 年份与日期标记阻止节庆和日常对话重复触发，dorm_scene 只记录神殿宿舍当前入口。
   * 年份初始为 0，天数初始为 -1。
   */
  /** 罗宾万圣节剧情已推进到的年份。 */
  robin_halloween_year: number;
  /** 惠特尼万圣节剧情已推进到的年份。 */
  whitney_halloween_year: number;
  /** 与凯拉尔度过万圣夜的年份。 */
  kylar_halloween_year: number;
  /** 悉尼万圣节剧情已推进到的年份。 */
  halloween_year: number;
  /** 圣诞节剧情已推进到的年份。 */
  christmas_year: number;
  /** 万圣节留宿已发生的年份。 */
  halloween_rest_year: number;
  /** 圣诞节留宿已发生的年份。 */
  christmas_rest_year: number;
  /** 西里斯庄园万圣节探访已发生的年份。 */
  sirris_halloween_visit_year: number;
  /** 是否已听说科学课换班的消息。 */
  science_hint: boolean;
  /** 上次在解剖示范后借阅课堂笔记的游戏日。 */
  science_notes_day: number;
  /** 是否已收到神殿宿舍的邀请。 */
  dorm_invited: boolean;
  /** 是否已到访过神殿宿舍。 */
  dorm_visited: boolean;
  /** 神殿宿舍当前入口标识，决定从哪个场景进入。 */
  dorm_scene: string;
  /** 万圣节对话已推进到的年份。 */
  halloween_talk_year: number;
  /** 圣诞节对话已推进到的年份。 */
  christmas_talk_year: number;
  /** 上次阅读事件的游戏日。 */
  read_day: number;
  /** 上次交谈事件的游戏日。 */
  talk_day: number;
  /** 上次调戏事件的游戏日。 */
  tease_day: number;
  /** 上次衣柜事件的游戏日。 */
  wardrobe_day: number;
  /** 上次花园事件的游戏日。 */
  garden_day: number;
  /** 上次宿舍事件的游戏日。 */
  quarters_day: number;
  /** 上次神殿沐浴事件的游戏日。 */
  temple_bath_day: number;
  /** 沐浴后返回的地点标识。 */
  bath_return: string;
  /** 上次试炼对话的游戏日。 */
  trial_talk_day: number;
  /** 上次触碰事件的游戏日。 */
  touch_day: number;
  /** 上次触碰的部位标识，空串表示未发生。 */
  touch_part: string;
  /** 神殿宿舍与西里斯庄园共用一次夜醒机会，故合并为一个游标。 */
  night_wake_day: number;
  /** 西里斯庄园的全部进度。 */
  estate: {
    /** 是否已受邀。 */
    invited: boolean;
    /** 是否已初访。 */
    visited: boolean;
    /** 约定晚间探访的游戏日。 */
    visit_day: number;
    /** 悉尼在约定时段接待过玩家的游戏日。 */
    visit_met_day: number;
    /** 原约和短信里提议的游戏日。只有回信才会改动 visit_day。 */
    visit_change?: { from: number; to: number; sirris_told?: true; status?: 'accepted' | 'declined' | 'closed' };
    /** 上次家人对话的标识。 */
    family_talk: string;
    /** 上次凯拉尔相关对话的标识。 */
    kylar_talk: string;
    /** 上次书房事件的游戏日。 */
    study_day: number;
    /** 最近一次整理讲义时，是否在获得经验前发现了科学错误。 */
    study_insight: boolean;
    /** 上次花园事件的游戏日。 */
    garden_day: number;
    /** 上次厨房事件的游戏日。 */
    kitchen_day: number;
    /** 上次房间事件的游戏日。 */
    room_day: number;
    /** 上次调戏事件的游戏日。 */
    tease_day: number;
    /** 上次食谱事件的游戏日。 */
    recipe_day: number;
    /** 上次沐浴探访的游戏日。 */
    bath_visit_day: number;
    /** 上次沐浴时的访客标识，空串表示无人。 */
    bath_visitor: string;
  };
}

// 西里斯庄园的邀请、初访、童年对话和每日互动均属于当前存档，不从窗口或 Passage 历史推断。
export const DEFAULT_SYDNEY_STATE: SydneyState = {
  confession_intrusion: 0,
  robin_halloween_year: 0,
  whitney_halloween_year: 0,
  kylar_halloween_year: 0,
  halloween_year: 0,
  christmas_year: 0,
  halloween_rest_year: 0,
  christmas_rest_year: 0,
  sirris_halloween_visit_year: 0,
  science_hint: false,
  science_notes_day: -1,
  dorm_invited: false,
  dorm_visited: false,
  dorm_scene: 'bed',
  halloween_talk_year: 0,
  christmas_talk_year: 0,
  read_day: -1,
  talk_day: -1,
  tease_day: -1,
  wardrobe_day: -1,
  garden_day: -1,
  quarters_day: -1,
  temple_bath_day: -1,
  bath_return: 'temple',
  trial_talk_day: -1,
  touch_day: -1,
  touch_part: '',
  night_wake_day: -1,
  estate: {
    invited: false,
    visited: false,
    visit_day: -1,
    visit_met_day: -1,
    family_talk: '',
    kylar_talk: '',
    study_day: -1,
    study_insight: false,
    garden_day: -1,
    kitchen_day: -1,
    room_day: -1,
    tease_day: -1,
    recipe_day: -1,
    bath_visit_day: -1,
    bath_visitor: ''
  }
};
