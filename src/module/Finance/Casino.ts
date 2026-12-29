import { earn } from './Achievements';
import Collection from './Banking/Collection';
import Blackjack, { type BlackjackState } from './Casino/Blackjack';
import Holdem, { type HoldemState } from './Casino/Holdem';
import ThreeCard, { type ThreeCardState } from './Casino/ThreeCard';
import SlotMachine, { type SlotMachineState } from './Casino/SlotMachine';
import SicBo, { type SicBoState } from './Casino/SicBo';
import { casino, type CasinoOptions, type CardTrickState } from './Casino/Options';

export const casinoPassage = 'Deadwood Reblooms Finance Casino';
export interface CasinoState {
  daily: Record<string, number | boolean | string>;
  blackjack: BlackjackState;
  holdem: HoldemState;
  watch?: HoldemState;
  three_card: ThreeCardState;
  slots: SlotMachineState;
  sic_bo: SicBoState;
  chips: number;
  suspicion: number;
  cheating_caught: number;
  banned_night: number;
  bribe_night: number;
  bribe_result: 'accepted' | 'refused' | null;
  trained: boolean;
  spray_reward_claimed: boolean;
  shifts: number;
  good_shifts: number;
  guest_night: number;
  atmosphere: number;
  statistics: {
    rounds: number;
    staked: number;
    paid: number;
    biggest_win: number;
    biggest_loss: number;
    successful_peeks: number;
    games: Record<string, number>;
    exchanged: number;
    redeemed: number;
    bank_day: number;
    night: number;
    night_profit: number;
    best_night_profit: number;
    winning_games: ('blackjack' | 'holdem' | 'three_card')[];
    win_streak: number;
    best_streak: number;
    wren_profit: number;
  };
  wren_visit: boolean;
  work_scenario: number | null;
  last_work_correct: boolean | null;
  last_chat_night: number;
  chat_topic: '' | 'work' | 'past' | 'gambling' | 'off_duty';
  chat_reply: '' | 'listen' | 'joke' | 'pressure' | 'apologise';
}

class Casino {
  public readonly blackjack: Blackjack;
  public readonly holdem: Holdem;
  public readonly watch: Holdem;
  public readonly threeCard: ThreeCard;
  public readonly slots = new SlotMachine();
  public readonly sicBo = new SicBo(this);

  public constructor(
    private readonly core: typeof maplebirch,
    public readonly options: CasinoOptions = casino
  ) {
    this.blackjack = new Blackjack(core, options.blackjack);
    this.holdem = new Holdem(core, options.holdem);
    this.watch = new Holdem(core, options.holdem, true);
    this.threeCard = new ThreeCard(core, options.three_card);
  }

  public get open(): boolean {
    return this.finance?.testing || Casino.openAt(Time.hour);
  }

  public static openAt(hour: number): boolean {
    return hour >= 18 || hour < 4;
  }

  public get night(): number {
    // 夜次以 4:00 为界，跨午夜的营业时段共用入场限制和当晚统计。
    const day = TimeConstants.secondsPerDay;
    const closing = 4 * TimeConstants.secondsPerHour;
    return Math.floor((Time.date.timeStamp - closing) / day) - Math.floor((Time.startDate.timeStamp - closing) / day);
  }

  public get barred(): boolean {
    return !this.finance?.testing && V.Finance.casino.banned_night === this.night;
  }

  public get armed(): boolean {
    return !!this.core.get('StreetLife')?.weapons.armed;
  }

  public get admission(): boolean {
    return !this.armed && (this.finance?.testing || (this.open && V.id > 0 && V.exposed <= 0 && !V.combat && !V.possessed && !V.statFreeze && !V.replayScene && V.stress < V.stressmax));
  }

  private get present(): boolean {
    return V.location === 'deadwood_reblooms_casino' && this.admission;
  }

  public get available(): boolean {
    return this.present && !this.barred;
  }

  public get arcadeAvailable(): boolean {
    return V.location === 'arcade' && V.exposed <= 0 && V.combat !== 1 && V.stress < V.stressmax && Time.hour !== 21 && ['day', 'dusk'].includes(Time.dayState);
  }

  public get sprayReward(): boolean {
    return this.available && !V.replayScene && !V.statFreeze && !V.possessed && !V.Finance.casino.spray_reward_claimed && V.Finance.casino.statistics.best_streak >= 5;
  }

  public get canReply(): boolean {
    return this.present && V.Finance.casino.work_scenario === null && !V.worn.face.type.includes('gag');
  }

  public get practised(): boolean {
    return V.Finance.casino.trained && V.Finance.casino.good_shifts >= 10;
  }

  public get canWork(): boolean {
    return this.workBlock === null;
  }

  public get workBlock(): 'unavailable' | 'trust' | 'bribe' | 'late' | 'holdem' | 'three_card' | 'blackjack' | 'bound' | 'gag' | 'tired' | null {
    if (!this.available) return 'unavailable';
    if ((C.npc.Marlow?.rage ?? 0) >= 10) return 'trust';
    if (V.Finance.casino.bribe_night === this.night && V.Finance.casino.bribe_result === 'accepted') return 'bribe';
    if (Time.hour >= 3 && Time.hour < 18) return 'late';
    if (this.holdem.active) return 'holdem';
    if (this.threeCard.state.phase === 'player') return 'three_card';
    if (this.blackjack.state.venue === 'casino' && this.blackjack.state.phase === 'player') return 'blackjack';
    if (window.pcAreArmsBound('any')) return 'bound';
    if (V.worn.face.type.includes('gag')) return 'gag';
    if (V.tiredness >= C.tiredness.max * 0.8) return 'tired';
    return null;
  }

  public get canTalk(): boolean {
    return this.canReply && V.Finance.casino.last_chat_night !== V.Finance.casino.guest_night;
  }

  public get bribeCost(): number {
    return 10000 + V.Finance.casino.cheating_caught * 5000;
  }

  public get canOfferBribe(): boolean {
    // 马洛只会为第二次出千通融，红盒和豪劫的禁令不在此列。
    const { casino } = V.Finance;
    return this.canReply && this.barred && casino.cheating_caught === 2 && C.npc.Marlow.init === 1 && casino.bribe_night !== this.night;
  }

  public bribe(): boolean {
    const { casino } = V.Finance;
    if (!this.canOfferBribe || V.money < this.bribeCost) return false;
    casino.bribe_night = this.night;
    const npc = C.npc.Marlow;
    const familiar = npc && (npc.love >= 10 || casino.good_shifts >= 3);
    if (!familiar || npc.rage >= 20) {
      casino.bribe_result = 'refused';
      return true;
    }
    this.core.SugarCube.Wikifier.wikifyEval(`<<money ${-this.bribeCost} "casino">>`);
    casino.banned_night = -1;
    casino.bribe_result = 'accepted';
    casino.suspicion = Math.min(100, casino.suspicion + 10);
    return true;
  }

  public get wrenExpected(): boolean {
    if (Time.hour < 22 || ![3, 5].includes(Time.weekDay) || V.wren.heist.tonight || C.npc.Wren?.init !== 1 || C.npc.Wren.state !== 'active' || !Memories.Wren.has('toldPcName')) return false;
    const { casino } = V.Finance;
    return casino.guest_night === this.night ? casino.wren_visit : this.guests().wren_visit;
  }

  // 入场前查日程和进门时用同一夜的种子，不提前重置赌馆。
  private guests() {
    const guests = this.core.get('DeadwoodReblooms')!.rand(`casino:${this.night}`);
    return { wren_visit: guests.int(1, 100) <= 35, atmosphere: guests.int(0, 9) };
  }

  public get wrenPresent(): boolean {
    return this.available && this.wrenExpected;
  }

  public get tableGuest(): string | null {
    return this.wrenPresent ? 'Wren' : null;
  }

  private get table(): Blackjack | Holdem | ThreeCard | undefined {
    switch (V.passage) {
      case 'Deadwood Reblooms Finance Blackjack':
        return this.blackjack.state.venue === 'casino' ? this.blackjack : undefined;
      case 'Deadwood Reblooms Finance Holdem':
      case 'Deadwood Reblooms Casino Salon':
        return this.holdem;
      case 'Deadwood Reblooms Finance Three Card':
        return this.threeCard;
    }
  }

  public get trick(): CardTrickState | undefined {
    return this.table?.state.trick;
  }

  private get target(): number {
    const game = this.table;
    if (!game) return -1;
    if (game === this.blackjack) return 1;
    return (game as Holdem | ThreeCard).state.seats.findIndex((seat, index) => index > 0 && !seat.folded);
  }

  private get distractionTarget(): number {
    if (this.table !== this.holdem) return this.target;
    return this.holdem.state.seats.findIndex((seat, index) => index > 0 && !seat.folded && seat.stack > 0);
  }

  public get opponent(): string {
    const game = this.table;
    if (this.trick?.used) return this.trick.opponent;
    if (game === this.blackjack) return 'Marlow';
    return game ? ((game as Holdem | ThreeCard).state.seats[this.target]?.name ?? '') : '';
  }

  public get canPeek(): boolean {
    return !!this.table?.canAct && !this.trick!.used && this.target > 0 && !window.pcAreArmsBound('both');
  }

  public get canDistract(): boolean {
    return !!this.table?.canAct && !this.trick!.used && this.distractionTarget > 0 && !V.worn.face.type.includes('gag');
  }

  public get cardsharp(): boolean {
    return V.Finance.casino.statistics.successful_peeks >= this.options.cardsharp_peeks;
  }

  public get peekSuspicion(): number {
    return this.cardsharp ? 5 : 10;
  }

  public get trickDifficulty(): number {
    return (this.cardsharp ? 300 : 400) + Math.floor(V.Finance.casino.suspicion / 10) * 100 + (['Wren', 'Marlow'].includes(this.opponent) ? 200 : 0);
  }

  public get distractionDifficulty(): number {
    const name = this.table === this.holdem ? this.holdem.state.seats[this.distractionTarget]?.name : this.opponent;
    return (name === 'Wren' ? 6000 : 4000) + Math.floor(V.Finance.casino.suspicion / 20) * 2000;
  }

  /** 每手牌共用一次机会，线索不改变牌堆，分心只影响对手的下一次行动。 */
  public attempt(action: 'peek' | 'distract', success: boolean): boolean {
    const { casino } = V.Finance;
    if (action === 'peek' ? !this.canPeek : action !== 'distract' || !this.canDistract) return false;
    const game = this.table!,
      trick = game.state.trick,
      target = action === 'peek' ? this.target : this.distractionTarget;
    trick.opponent = game === this.blackjack ? 'Marlow' : (game as Holdem | ThreeCard).state.seats[target].name;
    trick.used = true;
    if (action === 'distract') {
      trick.result = game === this.blackjack ? 'refused' : success ? 'distract' : 'miss';
      if (trick.result === 'distract') trick.distracted = target;
      return true;
    }
    casino.suspicion = Math.min(100, casino.suspicion + (success ? this.peekSuspicion : 25));
    if (casino.suspicion < 100 && (success || casino.suspicion < 60)) {
      trick.result = success ? 'peek' : 'noticed';
      if (success) {
        trick.peeked = target;
        casino.statistics.successful_peeks++;
      } else this.displease(1);
      return true;
    }
    // 先按原牌桌规则弃牌结算，再设置禁玩，未下注的筹码仍能取回。
    if (game === this.blackjack) {
      this.record('blackjack', game.state.bet, 0);
      Object.assign(game.state, { phase: 'done', result: 'loss', paid: true });
    } else if (game === this.threeCard) {
      this.threeCard.act('fold');
      this.threeCard.collectPayout();
    } else this.holdem.act('fold');
    trick.result = 'caught';
    casino.cheating_caught++;
    this.displease(5);
    if (casino.cheating_caught >= 2) casino.banned_night = this.night;
    return true;
  }

  private displease(amount: number): void {
    const npc = C.npc.Marlow;
    if (!npc) return;
    npc.love = Math.max(0, npc.love - amount);
    npc.rage = Math.min(30, (npc.rage ?? 0) + amount);
  }

  public get chipStacks(): { value: number; count: number }[] {
    let remaining = V.Finance.casino.chips;
    return this.options.denominations.flatMap(value => {
      const count = Math.floor(remaining / value);
      remaining %= value;
      return count > 0 ? [{ value, count }] : [];
    });
  }

  private get finance() {
    return this.core.get('Finance');
  }

  public get bankAvailable(): boolean {
    const bank = this.finance ? V.Finance.bank : undefined;
    return !!bank?.opened && bank.debit_card;
  }

  /** 现金仍由 money 宏扣除，借记卡复用金融模块的便士接口。 */
  public exchange(amount: number, method: 'cash' | 'bank' = 'cash'): boolean {
    const { casino } = V.Finance;
    if (!this.available || !this.options.exchanges.includes(amount) || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(casino.chips + amount)) return false;
    if (method === 'bank') {
      if (this.finance?.payFromBankPennies(amount) !== 'ok') return false;
    } else if (method !== 'cash' || V.money < amount) return false;
    if (!this.adjustChips(amount)) return false;
    casino.statistics.exchanged += amount;
    if (method === 'bank') casino.statistics.bank_day = Time.days;
    return true;
  }

  public borrow(): boolean {
    const collection = this.finance?.collection;
    if (!this.available || !collection || !Number.isSafeInteger(V.Finance.casino.chips + collection.terms.casino.principal) || !collection.borrow('casino')) return false;
    this.adjustChips(collection.terms.casino.principal);
    return true;
  }

  public get houseDebt(): number {
    const debt = V.Finance?.collection;
    return debt ? Collection.casinoDue(debt) : 0;
  }

  /** 下注与领奖共用账户，不允许透支或产生小数便士。 */
  public adjustChips(amount: number): boolean {
    const balance = V.Finance.casino.chips + amount;
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(balance) || balance < 0) return false;
    V.Finance.casino.chips = balance;
    return true;
  }

  /** 离席结清牌桌，剩余筹码保留在账户中。 */
  public leave(): void {
    V.Finance.casino.sic_bo.bets = {};
    this.adjustChips(this.holdem.cashOut());
    this.adjustChips(this.threeCard.leave());
    if (this.blackjack.state.venue === 'casino') {
      this.adjustChips(this.blackjack.collectPayout());
      this.blackjack.leave();
    }
  }

  /** 只有柜台兑换才会清空筹码余额，重复兑换不会再次付款。 */
  public cashOut(method: 'cash' | 'bank'): { paid: number; repaid: number } {
    if (method !== 'cash' && (method !== 'bank' || !this.bankAvailable)) return { paid: 0, repaid: 0 };
    this.leave();
    const chips = V.Finance.casino.chips;
    const paid = V.Finance?.collection ? Collection.redeemChips(V.Finance, chips) : chips;
    if (method === 'bank') this.finance!.creditBankPennies(paid);
    V.Finance.casino.chips = 0;
    V.Finance.casino.statistics.redeemed += paid;
    if (method === 'bank' && paid > 0) V.Finance.casino.statistics.bank_day = Time.days;
    return { paid, repaid: chips - paid };
  }

  /** 只在手牌或转轮真正结算时记账。买入、换筹码和取回本金不是赢利。 */
  public record(game: 'blackjack' | 'holdem' | 'three_card' | 'slots' | 'sic_bo', stake: number, payout: number, opponent = '', venue: 'casino' | 'private' = 'casino'): void {
    if (!Number.isSafeInteger(stake) || !Number.isSafeInteger(payout) || stake < 0 || payout < 0) return;
    const stats = V.Finance.casino.statistics;
    stats.rounds++;
    stats.staked += stake;
    stats.paid += payout;
    stats.games[game] = (stats.games[game] ?? 0) + 1;
    const profit = payout - stake;
    stats.biggest_win = Math.max(stats.biggest_win, profit);
    stats.biggest_loss = Math.max(stats.biggest_loss, -profit);
    // 私人牌局计入输赢总账，不刷赌场当晚连胜与柜台奖励。
    if (venue === 'private') return;
    if (stats.night !== this.night) {
      stats.night = this.night;
      stats.night_profit = 0;
      stats.win_streak = 0;
      stats.winning_games = [];
    }
    stats.night_profit += profit;
    stats.best_night_profit = Math.max(stats.best_night_profit, stats.night_profit);
    // 连胜只计算付过赌注的牌局，平局和输局中断，转轮不参与牌局连胜。
    if (game !== 'slots' && game !== 'sic_bo' && stake > 0) {
      if (profit > 0 && !stats.winning_games.includes(game)) {
        stats.winning_games.push(game);
        if (stats.winning_games.length === 3) earn(this.core, 'Deadwood Reblooms Full House');
      }
      stats.win_streak = profit > 0 ? stats.win_streak + 1 : 0;
      stats.best_streak = Math.max(stats.best_streak, stats.win_streak);
    }
    if (opponent === 'Wren') stats.wren_profit += profit;
  }

  public enter(): void {
    const { casino } = V.Finance;
    V.location = 'deadwood_reblooms_casino';
    V.outside = 0;
    V.bus = 'connudatus';
    const night = this.night;
    if (casino.guest_night !== night) {
      Object.assign(casino, this.guests());
      delete casino.watch;
      casino.guest_night = night;
      casino.suspicion = 0;
      casino.cheating_caught = 0;
    }
  }

  public beginWork(): boolean {
    const { casino } = V.Finance;
    if (!this.canWork || !casino.trained || casino.work_scenario !== null) return false;
    casino.work_scenario = maplebirch.get('DeadwoodReblooms')!.random.int(0, 2);
    casino.last_work_correct = null;
    return true;
  }

  public finishWork(choice: number): number {
    const { casino } = V.Finance;
    // 接班条件由点击时检查。完成一小时后即使已停止接新班，也照常结算这班。
    if (
      this.core.passage.title !== 'Deadwood Reblooms Casino Work' ||
      casino.work_scenario === null ||
      ![0, 1, 2].includes(casino.work_scenario) ||
      ![0, 1].includes(choice) ||
      V.replayScene ||
      V.statFreeze ||
      V.frozenValues ||
      V.possessed ||
      V.combat ||
      V.nextPassage ||
      V.nextPassageCheck
    )
      return 0;
    const correct = choice === [0, 1, 0][casino.work_scenario];
    Object.assign(casino, { work_scenario: null, last_work_correct: correct, shifts: casino.shifts + 1, good_shifts: casino.good_shifts + (correct ? 1 : 0) });
    if (correct && C.npc.Marlow) C.npc.Marlow.rage = Math.max(0, (C.npc.Marlow.rage ?? 0) - 2);
    return correct ? 4000 : 3000;
  }
}

export default Casino;
