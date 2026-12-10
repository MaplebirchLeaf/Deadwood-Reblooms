import type { PartnershipState } from '../../Finance/Partnership';
import type { RobinTempleState } from './robin/temple';

/** 气球摊位的走向，resolved 表示该支线已经收束。 */
export type BalloonRoute = 'none' | 'cooperate' | 'compete' | 'resolved';
/** 收容所（精神病院）路线状态。 */
export type AsylumStatus = 'home' | 'admitted' | 'recovering';
/** 医生游戏的进度。0 未入门，1 已玩过，2 会由罗宾主动提出。 */
export type DoctorStage = 0 | 1 | 2;
/** 罗宾店铺的开办阶段。 */
export type ShopStage = 'none' | 'planning' | 'applied' | 'site' | 'inspected' | 'permitted';

export interface RobinState {
  temple: RobinTempleState;
  schedule: {
    work: 'cafe' | 'tutor' | 'off' | '';
    work_day: number;
    cafe_settled_day: number;
  };
  lemonade: number;
  chocolate: number;
  tutor: boolean;
  shop: boolean;
  investment: PartnershipState;
  topics: {
    lemonade: number;
    chocolate: number;
    tutor: boolean;
    shop: boolean;
  };
  shop_stage: ShopStage;
  shop_application_day: number;
  shop_inspection_day: number;
  shop_bank_supported: boolean;
  pc_loan: number;
  shop_stock: number;
  shop_receipt: { assistant: string; price: number } | null;
  shop_staff: number;
  shop_applicant: 'adult' | 'orphan';
  shop_roster: string[];
  shop_flowers: boolean;
  flower_stock: Record<string, number>;
  shop_popcorn: boolean;
  shop_balloons: boolean;
  balloon: BalloonRoute;
  balloon_wins: number;
  balloon_day: number;
  reserve: number;
  anonymous_gift?: number;
  anonymous_gift_day?: number;
  care_fund: number;
  weekly_income: number;
  fish_cooked: boolean;
  fish_grill: boolean;
  fish_sold_day: number;
  fish_sold_today: number;
  fish_earnings_today: number;
  fish_selection: string;
  flower_selection: string;
  fish_amount: number;
  fish_return: 'stall' | 'shop';
  fish_date_day: number;
  fish_date_active: boolean;
  fish_date_catch_start: number;
  week: number;
  self_rent: boolean;
  both_rent: boolean;
  rebellion: boolean;
  victories: number;
  allies: boolean;
  solidarity: boolean;
  bailey_defeated: boolean;
  meteor_day: number;
  intimacy_site: 'shop' | 'lemonade' | 'chocolate' | 'meteor' | 'swim' | 'fishing' | null;
  meteor_return: string;
  swim_day: number;
  tutor_day: number;
  tutor_lessons: number;
  tutor_week: number[];
  tutor_subject: number;
  market_day: number;
  market_sales: number;
  wren_stall_talk: boolean;
  shop_day: number;
  stall_taste_day: number;
  shop_taste_day: number;
  shop_purchase_turn: number;
  sale_event_day: number;
  school_drinks_day: number;
  school_wake_day: number;
  doctor: {
    stage: DoctorStage;
    day: number;
    count: number;
    active: boolean;
  };
  night_day: number;
  night_outcome_day: number;
  asylum: {
    status: AsylumStatus;
    checked_day: number;
    severe_days: number;
    admitted_day: number;
    days_confined: number;
    met: boolean;
    plan: number;
    plan_day: number;
    visit_day: number;
    warning_day: number;
    warning_visit_day: number;
    saved_debt: number;
    tentacle_day: number;
    tentacle_wave: number;
    tentacle_steps: number;
    tentacle_ambush: boolean;
    tentacle_close: number;
  };
}
