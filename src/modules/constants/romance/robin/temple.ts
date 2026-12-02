/** 沿用原版共同净化机制，回合状态由模块独立保存。 */
export interface RobinTemplePunishment {
  joint: boolean;
  started: boolean;
  /** 净化经历与支持跨休息保存，只在结束时结算持续创伤。 */
  robin_trauma: number;
  robin_comfort: number;
  timer: number;
  repeats: number;
  phase: number;
  action: '' | 'Player' | 'Robin' | 'Sydney' | 'Vibrate';
  result: 'active' | 'rest' | 'passed' | 'hospital';
  /** 记录本轮失败原因，供原版同款文本分流。 */
  cause: '' | 'pain' | 'arousal' | 'partnerPain' | 'partnerArousal' | 'hospital' | 'passed';
  /** 由哪一位同伴触发同伴类失败，供三名参与者时的文本选用。 */
  cause_target: 'Robin' | 'Sydney' | '';
  choice: 'hold' | 'belt' | 'hit' | 'plead' | 'touch' | 'close';
  target: 'Robin' | 'Sydney' | 'both';
  partners: Partial<Record<'Robin' | 'Sydney', { pain: number; arousal: number; hold: number; belt: number; hit: number; plead: number; touch: number }>>;
}

/** 与原版 $sydneyConfession 同构，供忏悔室亲密分支在战斗读档后仍能续接。 */
export interface RobinTempleConfession {
  sound: number;
  attendant: string;
  state: '' | 'present' | 'leaving' | 'gone' | 'exposed';
  pronoun: 'm' | 'f';
  choice: '' | 'forgive' | 'repent' | 'contrition' | 'correct';
}

/** 路线状态保存在当前 SugarCube 存档中，不属于浏览器会话。 */
export type RobinTempleForm = 'fox' | 'wolf' | 'cat' | 'bird' | 'cow' | 'horse' | 'whale' | 'raven';

/** 异教仪式路线只记录实际完成的调查、共同见闻、谈话与选择。 */
export interface SecretPromiseState {
  stage: 'none' | 'research' | 'travelling' | 'decision' | 'ritual' | 'complete';
  /** 调查开始时已有的承诺，第二份誓约不改变第一份的归属。 */
  first: '' | 'Robin' | 'Sydney';
  robin_day: number;
  sydney_day: number;
  survey_day: number;
  /** 初次同行的共同见闻，后续决定可在当晚谈妥，也可留待私下谈话。 */
  witness_day: number;
  /** 当晚的诱导及单次诡术检定结果，不因重访重新抽取。 */
  appeal: '' | 'promise' | 'danger';
  persuaded: boolean;
  prepared: boolean;
  night: number;
  trial: '' | 'burden' | 'exit';
  /** 岸边后续同席的进行状态，读档后仍能回到该场景。 */
  rite_active: boolean;
  /** 亵渎仪式阶段。0 未开始，1 下沉，2 触手，3 致幻，4 同席，5 再下潜，6 合唱，7 收束。 */
  rite_stage: number;
  /** 同席阶段的连续次数。与祈祷室的 loveDrunk 同构，每次重入递增，驱动台词与致幻加深。 */
  rite_round: number;
  /** 完成誓约后，由岸上的后日谈消费此标记以免重复结算。 */
  rite_done: boolean;
  followup: 'none' | 'meal' | 'records' | 'complete' | 'declined';
  /** 只记录门后异声的实际应对。旧完成记录留空，不推断玩家选择。 */
  followup_choice: '' | 'listen' | 'hold' | 'leave';
  dream: { active: boolean; day: number; stage: number; round: number; seen: boolean };
}

export interface RobinTempleState {
  stage: 'none' | 'invited' | 'scheduled' | 'failed' | 'member' | 'approved' | 'promised';
  temple_promised: '' | 'Robin';
  chastity_timer: number;
  monthly_checked: boolean;
  exam_day: number;
  prepared_day: number;
  /** 同行结束后恢复原版安排，包括提前回家或提前起床的地点覆盖。 */
  visit_override: { location: string; during: number[] } | null;
  /** 自宅谈话的实际出发住处，返回时重新核对同住资格。 */
  talk_home: string | null;
  /** 弥撒入场时的实际同场者与每日一次的无耗时回应，不计共同职务。 */
  mass: { day: number; robin: boolean; sydney: boolean; replied: boolean };
  service: number;
  grace: number;
  pendant: boolean;
  faith_band: 'steady' | 'belief' | 'doubt';
  faith_transition: '' | 'belief' | 'doubt';
  faith_review_day: number;
  assessment_fire: boolean;
  assessment_passed: boolean;
  assessment_day: number;
  assessment_bonus: number;
  abandoned: boolean;
  work_day: number;
  vigil_attempt_day: number;
  vigil_attending: boolean;
  vigil_with_robin: boolean;
  vigil_result: '' | 'passed' | 'failed';
  vigil_followup: boolean;
  evaluation_day: number;
  evaluation_marks: number;
  evaluation_answer: string;
  evaluation_phase: number;
  /** 是否已由剧情解锁第二份誓约。 */
  dual_promise: boolean;
  secret: SecretPromiseState;
  punish: RobinTemplePunishment | null;
  confession_day: number;
  /** 罗宾最近一次与 PC 亲密的日子与累计次数，供告解事件与原版口径对齐。 */
  intimacy_day: number;
  intimacy_count: number;
  confession: RobinTempleConfession | null;
  prayer_day: number;
  rest_day: number;
  hospital_day: number;
  hospital_stage: '' | 'waiting' | 'discharged' | 'therapy' | 'rescue' | 'vanilla';
  hospital_support: boolean;
  prayer_event_day: number;
  prayer_event: number;
  prayer_event_done: boolean;
  prayer_event_resolved: boolean;
  walk_day: number;
  night_day: number;
  night_scene: 'rain' | 'voice' | 'blanket' | 'embers' | 'ledger' | '';
  intimacy_active: boolean;
  spear_seen: boolean;
  spear_return_seen: boolean;
  transformation_day: number;
  transformation_count: number;
  transformation_kind: RobinTempleForm | '';
  donation_day: number;
  donation_amount: number;
  clasp_discussed: boolean;
  clasp_equipped: boolean;
  clasp_request: '' | 'remove' | 'refit';
  choir?: boolean;
  choir_practice_day?: number;
}
