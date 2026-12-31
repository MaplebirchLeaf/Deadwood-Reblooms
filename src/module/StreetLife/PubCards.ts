import type StreetLife from '../StreetLife';
import defaults from '../Finance/Defaults';
import Blackjack, { type BlackjackState } from '../Finance/Casino/Blackjack';
import Holdem, { type HoldemState } from '../Finance/Casino/Holdem';

export const pubPassage = 'Smuggler Pub';
export const pubCardPassages = {
  blackjack: 'Deadwood Reblooms Smuggler Pub Blackjack',
  holdem: 'Deadwood Reblooms Smuggler Pub Holdem'
} as const;
type PubGame = keyof typeof pubCardPassages;
type PubCardSession = { game: 'blackjack'; table: BlackjackState } | { game: 'holdem'; table: HoldemState };
export interface PubCardsState {
  revision: number;
  session: PubCardSession | null;
}

const blackjackBets = [100, 500, 1000];
const holdemBuyIns = [500, 1000, 2000];

class PubBlackjack extends Blackjack {
  public constructor(private readonly cards: PubCards) {
    super(cards.street.core, { bets: blackjackBets, outside_limit: 1000 });
  }

  public override get state(): BlackjackState {
    const session = this.cards.session;
    if (session?.game !== 'blackjack') throw new Error('No active pub blackjack table');
    return session.table;
  }

  public override get available(): boolean {
    return this.cards.atTable('blackjack');
  }
}

class PubHoldem extends Holdem {
  public constructor(private readonly cards: PubCards) {
    super(cards.street.core, { buy_ins: holdemBuyIns, salon_buy_ins: [], seats: [3, 4], big_blind_divisor: 50 });
  }

  public override get state(): HoldemState {
    const session = this.cards.session;
    if (session?.game !== 'holdem') throw new Error('No active pub hold’em table');
    return session.table;
  }

  public override get available(): boolean {
    return this.cards.atTable('holdem');
  }

  public override get buyIns(): readonly number[] {
    return this.options.buy_ins;
  }

  public override get funds(): number {
    return V.money;
  }

  protected override get names(): string[] {
    return Array.from({ length: this.tableSize }, (_, index) => (index === 0 ? 'player' : index === 1 ? 'regular' : `guest_${index}`));
  }

  protected override get feeCap(): number {
    return 0;
  }

  protected override get refill(): boolean {
    return false;
  }

  // 酒吧的牌局只结算现金，不写赌场统计或人物关系。
  protected override record(): void {}
}

export default class PubCards {
  public readonly blackjack: PubBlackjack;
  public readonly holdem: PubHoldem;

  public constructor(public readonly street: StreetLife) {
    this.blackjack = new PubBlackjack(this);
    this.holdem = new PubHoldem(this);
  }

  public get session(): PubCardSession | null {
    return V.StreetLife.pub_cards.session;
  }

  public get revision(): number {
    return V.StreetLife.pub_cards.revision;
  }

  private get available(): boolean {
    return V.location === 'underground' && this.street.available && !window.pcAreArmsBound('any');
  }

  public get canEnter(): boolean {
    // 0.5.14.7 的西风和伦恩初见在普通酒吧选项前。
    return (
      this.street.core.passage.title === pubPassage &&
      this.available &&
      !(V.temple_spear_mission >= 1 && !Memories.Zephyr.has('metPcAtSmugglerPub')) &&
      !(C.npc.Wren.love >= 40 && !Memories.Wren.has('metPcAtSmugglerPub'))
    );
  }

  public atTable(game: PubGame): boolean {
    return this.session?.game === game && this.street.core.passage.title === pubCardPassages[game] && this.available;
  }

  public enter(game: PubGame): boolean {
    if (!Object.hasOwn(pubCardPassages, game) || !this.canEnter) return false;
    this.close();
    V.StreetLife.pub_cards.session =
      game === 'blackjack'
        ? { game, table: { ...clone(defaults.casino.blackjack), venue: 'pub', bet: blackjackBets[0], return_passage: pubPassage } }
        : { game, table: { ...clone(defaults.casino.holdem), buy_in: holdemBuyIns[0], table_size: 3 } };
    V.StreetLife.pub_cards.revision++;
    return true;
  }

  public action(game: PubGame, action: string, amount: number, revision: number): boolean {
    if (revision !== this.revision || this.session?.game !== game || this.street.core.passage.title !== pubCardPassages[game]) return false;
    if (action === 'cashout') return this.close();
    if (!this.atTable(game)) return false;
    let accepted = false;
    let minutes = 0;
    if (game === 'blackjack') {
      const table = this.blackjack;
      if (action === 'bet') {
        const oldBet = table.bet;
        table.bet = amount;
        accepted = oldBet !== table.bet;
      } else if (action === 'start' || action === 'hit' || action === 'stand') {
        accepted = action === 'start' ? table.start() : action === 'hit' ? table.hit() : table.stand();
        if (accepted) {
          if (action === 'start') this.money(-table.bet);
          this.money(table.collectPayout());
          minutes = action === 'start' ? 2 : 1;
        }
      }
    } else {
      const table = this.holdem;
      switch (action) {
        case 'seats': {
          const oldSize = table.tableSize;
          table.tableSize = amount;
          accepted = oldSize !== table.tableSize;
          break;
        }
        case 'join':
          accepted = table.join(amount);
          if (accepted) this.money(-amount);
          break;
        case 'deal':
          accepted = table.deal();
          minutes = 2;
          break;
        case 'fold':
        case 'check':
        case 'call':
        case 'raise':
        case 'allin':
          accepted = table.act(action, amount);
          minutes = 1;
          break;
      }
    }
    if (!accepted) return false;
    V.StreetLife.pub_cards.revision++;
    if (minutes) this.street.core.SugarCube.Wikifier.wikifyEval(`<<pass ${minutes}>>`);
    return true;
  }

  private money(amount: number): void {
    if (amount) this.street.core.SugarCube.Wikifier.wikifyEval(`<<money ${amount}>>`);
  }

  // 未完的二十一点视为弃局。德州扑克弃牌后按剩余现金结算。
  public close(): boolean {
    const session = this.session;
    if (!session || V.replayScene || V.statFreeze || V.frozenValues) return false;
    const payout = session.game === 'blackjack' ? this.blackjack.collectPayout() : this.holdem.cashOut();
    V.StreetLife.pub_cards.session = null;
    V.StreetLife.pub_cards.revision++;
    this.blackjack.animation = null;
    this.money(payout);
    return true;
  }
}
