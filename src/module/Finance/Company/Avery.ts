import type Company from './Company';
import PrivateCards, { privateCardsPassage, type PrivateCardsState } from './PrivateCards';

export interface CompanyAveryState {
  talk_day: number;
  topic: 'work' | 'boundary' | 'cancel' | 'personal' | 'competition' | 'invitation' | 'dream' | null;
  business_only: boolean;
  invitation_day: number;
  invitation_choice: 'accepted' | 'declined' | 'business' | null;
  date_day: number;
  date_state: 'scheduled' | 'native' | 'cancelled' | 'missed' | null;
  dinner_day: number;
  papers_read: boolean;
  site_visited: boolean;
  invited: boolean;
  cards_guest: boolean;
  cards_refused_drinks: boolean;
  mansion_guest: boolean;
  cards: PrivateCardsState;
}

export default class CompanyAvery {
  public readonly cards: PrivateCards;

  public constructor(private readonly company: Company) {
    this.cards = new PrivateCards(company.finance);
  }

  public preInit(): void {
    const core = this.company.finance.core;
    // 只有 PC 明确阻止人身下注后才改变结算与离场，默认四条原版赢家路线仍照常运行。
    core.dynamic.State.add('gate', ':deadwood-reblooms-private-cards-guest-finish', {
      forceExit: true,
      cond: () => this.cards.present && !!V.avery_cards && V.Finance.company.avery.cards_guest,
      output: 'deadwood-reblooms-private-cards-guest-finish',
      extra: { passage: ['Avery Cards 9'] }
    });
    core.dynamic.State.add('gate', ':deadwood-reblooms-private-cards-bailey-guest', {
      forceExit: true,
      cond: () => !!V.Finance?.company && !V.replayScene && !V.statFreeze && !V.possessed && !!V.avery_cards && V.Finance.company.avery.cards_guest,
      output: 'deadwood-reblooms-private-cards-bailey-guest',
      extra: { passage: ['Avery Cards Bailey 2'] }
    });
    core.dynamic.Time.add('onDay', ':deadwood-reblooms-company-avery-date', {
      exact: true,
      action: () => this.advanceDate()
    });
    core.on(':passagestart', () => {
      if (!V.Finance?.company) return;
      if (core.passage.title === 'Avery Cards' && !V.replayScene && !V.statFreeze) {
        V.Finance.company.avery.cards_guest = false;
        V.Finance.company.avery.cards_refused_drinks = false;
      }
      this.advanceDate();
      // 原版继续控制酒类、最后一局及离场，支线中断只结清自带的筹码。
      if (V.Finance.company.avery.cards.mode && !['Avery Cards 6', privateCardsPassage].includes(core.passage.title)) this.cards.close();
    });
  }

  public get available(): boolean {
    const shareholders = this.company.shareholders;
    return shareholders.available && C.npc.Avery.init === 1 && (shareholders.director || shareholders.controller);
  }

  public get canTalk(): boolean {
    return this.available && V.Finance.company.avery.talk_day !== Math.floor(Time.days);
  }

  /** 股东以私人来宾身份入场，保留原版古物前置，不要求收养资格。 */
  public get canEnter(): boolean {
    return this.available && V.auriga_artefact !== undefined && V.avery_mansion === undefined && V.avery_fate === undefined;
  }

  public get peer(): boolean {
    return (
      this.company.shareholders.director ||
      this.company.shareholders.controller ||
      this.company.partner ||
      (V.Finance.company.name !== null && V.Finance.company.office) ||
      this.company.finance.industry.owned.length > 0
    );
  }

  /** 与拒绝侍酒共用身份标准，只计现金和可用存款，不把授信额度当作底气。 */
  public get guest(): boolean {
    return this.peer || this.company.finance.spendingMoney >= 5000000;
  }

  public get dateFree(): boolean {
    return !V.averydate && !V.averydatedone && !V.averydatemissed && !(V.avery_valentines?.invite && !V.avery_valentines.done);
  }

  public get canInvite(): boolean {
    const { avery } = V.Finance.company;
    return (
      this.available &&
      this.dateFree &&
      avery.date_state !== 'scheduled' &&
      !avery.business_only &&
      ['work', 'personal'].includes(avery.topic ?? '') &&
      avery.talk_day === Math.floor(Time.days) &&
      Math.floor(Time.days) >= avery.invitation_day + 7 &&
      !V.averyseen &&
      !V.avery_mansion?.date_seen
    );
  }

  public answer(choice: NonNullable<CompanyAveryState['invitation_choice']>): boolean {
    if (!this.canInvite) return false;
    const { avery } = V.Finance.company;
    avery.invitation_day = Math.floor(Time.days);
    avery.invitation_choice = choice;
    if (choice === 'accepted') {
      avery.date_day = avery.invitation_day + 7 - Time.weekDay;
      avery.date_state = 'scheduled';
    } else if (choice === 'business') {
      avery.business_only = true;
    }
    return true;
  }

  public advanceDate(): void {
    const state = V.Finance.company.avery;
    const day = Math.floor(Time.days);
    if (V.replayScene || V.statFreeze || state.date_state !== 'scheduled' || day < state.date_day) return;
    if (C.npc.Avery?.state !== 'active' || V.avery_injury || ['fallen', 'kicked'].includes(V.avery_fate) || !this.dateFree) {
      state.date_state = 'cancelled';
    } else if (day === state.date_day && Time.weekDay === 7) {
      V.averydate = 1;
      state.date_state = 'native';
    } else {
      V.averydatemissed = 1;
      state.date_state = 'missed';
    }
  }

  public advanceRelationship(day: number): void {
    const { finance, shareholders } = this.company;
    const state = V.Finance.company;
    const avery = C.npc.Avery;
    const { minutes, last_dom_day } = V.Finance.company.shareholders;
    const contactDay = Math.max(minutes?.passed ? minutes.day : -1, V.Finance.company.avery.talk_day);
    if (
      contactDay < 0 ||
      day <= contactDay ||
      day > contactDay + 7 ||
      state.rent_arrears !== 0 ||
      V.Finance.collection.amount !== 0 ||
      avery?.init !== 1 ||
      avery.state !== 'active' ||
      V.avery_injury ||
      V.avery_mansion?.schedule === 'away' ||
      ['fallen', 'kicked'].includes(V.avery_fate)
    )
      return;

    // 补结旧账时只计该日已交割的股票，避免提前享受新身份。
    const held = finance.market.settled('AVY', day);
    const total = V.Finance.market.shares.AVY.total;
    const controller = held > total / 2;
    const director = V.Finance.company.shareholders.board && held / total >= shareholders.terms.board_share;
    if (!controller && !director) return;

    const { Wikifier } = finance.core.SugarCube;
    if (avery.rage > 0) Wikifier.wikifyEval('<<npcincr Avery rage -1>>');
    // 两种身份共用七天限额，换身份不会重置计时或抬高已有低值。
    const domChange = Math.min(1, Math.max(0, avery.dom - (controller ? 25 : 50)));
    if (domChange > 0 && (last_dom_day < 0 || day >= last_dom_day + 7)) {
      V.Finance.company.shareholders.last_dom_day = day;
      Wikifier.wikifyEval(`<<npcincr Avery dom ${-domChange}>>`);
    }
  }

  public get canDinner(): boolean {
    return (
      this.company.available &&
      C.npc.Avery?.state === 'active' &&
      (this.company.shareholders.director || this.company.shareholders.controller) &&
      V.averydateattended === 1 &&
      V.averydatedone === 1 &&
      V.NPCList?.[0]?.fullDescription === 'Avery' &&
      V.Finance.company.avery.dinner_day !== Math.floor(Time.days) &&
      !(V.rng >= 51 && C.npc.Avery.love >= 20 && V.settings.footFetishEnabled)
    );
  }

  public get project(): boolean {
    return !!V.avery_mansion && V.avery_tower?.intro === 1 && !V.avery_fate;
  }

  public get canResearch(): boolean {
    return this.available && this.project;
  }

  public get canVisit(): boolean {
    return (
      this.company.available &&
      this.project &&
      V.Finance.company.avery.papers_read &&
      (this.company.shareholders.director || this.company.shareholders.controller) &&
      !V.Finance.company.avery.site_visited
    );
  }

  public get canPrepare(): boolean {
    const { avery } = V.Finance.company;
    return this.canTalk && this.project && V.avery_tower.stage >= 2 && avery.papers_read && avery.site_visited && !avery.invited;
  }

  public get ceremony(): boolean {
    return (
      !V.replayScene &&
      !V.statFreeze &&
      !V.possessed &&
      V.combat !== 1 &&
      !V.frozenValues &&
      !!V.silenceNotifications &&
      V.avery_tower?.stage === 3 &&
      !V.avery_fate &&
      V.NPCList?.[0]?.fullDescription === 'Avery' &&
      V.NPCList?.[2]?.fullDescription === 'Harper' &&
      V.Finance.company.avery.invited
    );
  }
}
