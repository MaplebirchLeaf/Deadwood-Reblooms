export interface WhitneyState {
  /**
   * 是否已完成地下营救。
   * 地下营救与巷子里的原版营救是两件独立的事，不能共用 $whitneyrescued。
   */
  rescued: boolean;
  /** 上次进行善后对话的游戏日，用于限制每日一次。 */
  aftercare_day: number;
  /** 已在学校善后以后，于公园或公寓再次见面。 */
  reunited?: true;
  /** 上次在码头遇见惠特尼的游戏日。 */
  pier_day: number;
  /** 上次在公寓门口遇见惠特尼的游戏日。 */
  flats_day: number;
  /** 上次在公寓里与惠特尼听音乐的游戏日。 */
  music_day: number;
  /** 听过公寓里弹错的乐句，或已经当面接过录音的话题。 */
  riff?: 'heard' | 'met';
  /** 上次在公寓里与惠特尼进行亲密互动的游戏日。 */
  hang_day: number;
  /** 上次在公园喷泉边与惠特尼发生日常/霸凌互动的游戏日。 */
  park_day: number;
}

export const DEFAULT_WHITNEY_STATE: WhitneyState = {
  rescued: false,
  aftercare_day: -1,
  pier_day: -1,
  flats_day: -1,
  music_day: -1,
  hang_day: -1,
  park_day: -1
};
