import { cardImage, cardReady } from './PlayingCards';
import type Holdem from '../../../modules/LifeSimulation/Casino/Holdem';
import type ThreeCard from '../../../modules/LifeSimulation/Casino/ThreeCard';
import type { PlayingCard } from '../../../modules/LifeSimulation/Casino/Blackjack';
import { casinoPassage } from '../../../modules/LifeSimulation/Casino';
import { privateCardsPassage } from '../../../modules/Finance/Company/PrivateCards';

const holdemPassage = 'Deadwood Reblooms Life Simulation Holdem';
const threeCardPassage = 'Deadwood Reblooms Life Simulation Three Card';
const watchPassage = 'Deadwood Reblooms Casino Lounge Watch';
interface CashTableView {
  widget: string;
  action: (action: string, amount: number) => boolean;
}

/** Twee 负责桌面、文案与选项，这里只加载牌面、处理加注输入及动画。 */
class TableView {
  public readonly root = document.createElement('div');
  private readonly loads: Promise<unknown>[] = [];
  private readonly images: HTMLImageElement[] = [];

  public constructor(
    private readonly core: typeof maplebirch,
    private readonly mode: 'holdem' | 'three' | 'watch' | 'private',
    private readonly game: Holdem | ThreeCard,
    private readonly cashTable?: CashTableView
  ) {
    this.root.id =
      mode === 'private' ? 'deadwood-reblooms-private-cards' : mode === 'watch' ? 'deadwood-reblooms-poker-watch' : mode === 'holdem' ? 'deadwood-reblooms-holdem' : 'deadwood-reblooms-three-card';
    const widget = cashTable?.widget ?? (['watch', 'private'].includes(mode) ? `<<deadwood-reblooms-poker-holdem-view '${mode}'>>` : `<<deadwood-reblooms-poker-${mode}-view>>`);
    this.root.append(core.SugarCube.Wikifier.wikifyEval(widget));
    for (const spot of this.root.querySelectorAll<HTMLElement>('[data-cards]')) {
      const cards = spot.dataset.cards === 'board' ? (game as Holdem).state.board : (game.state.seats[Number(spot.dataset.cards)]?.cards ?? []);
      this.cards(spot, cards, spot.dataset.visible === 'true', Number(spot.dataset.placeholders ?? 0), spot.dataset.peek === 'true');
    }
    for (const input of this.root.querySelectorAll<HTMLInputElement>('input[data-disabled]')) input.disabled = input.dataset.disabled === 'true';
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
      button.disabled = button.dataset.disabled === 'true';
      button.addEventListener('click', () => {
        if (button.disabled || this.root.inert) return;
        let amount = Number(button.dataset.amount ?? 0);
        if (['holdem', 'private'].includes(mode) && button.dataset.action === 'raise') {
          const input = this.root.querySelector<HTMLInputElement>('.poker-raise input')!;
          if (!input.reportValidity()) return;
          amount = Math.round(Number(input.value) * 100);
        }
        this.act(button.dataset.action!, amount);
      });
    }
  }

  private act(action: string, amount: number): void {
    if (this.root.inert) return;
    this.root.inert = true;
    if (this.cashTable) {
      if (!this.cashTable.action(action, amount)) this.root.inert = false;
      return;
    }
    if (this.mode === 'private') {
      this.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-private-cards-action '${action}' ${amount}>>`);
      if (this.core.passage.title === privateCardsPassage) this.core.SugarCube.Engine.play(privateCardsPassage);
      else this.root.inert = false;
      return;
    }
    if (this.mode === 'watch') {
      if ((this.game as Holdem).next() && this.core.passage.title === watchPassage) this.core.SugarCube.Engine.play(watchPassage);
      else this.root.inert = false;
      return;
    }
    const inSalon = this.mode === 'holdem' && this.core.passage.title === 'Deadwood Reblooms Casino Salon';
    this.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-casino-table-action '${this.mode}' '${action}' ${amount}>>`);
    const passage = inSalon ? 'Deadwood Reblooms Casino Salon' : this.mode === 'holdem' ? holdemPassage : threeCardPassage;
    if (this.core.passage.title === passage) {
      if (action === 'seats' || (this.mode === 'holdem' && action === 'join') || (this.mode === 'three' && ['ante', 'look'].includes(action))) {
        this.core.SugarCube.Wikifier.wikifyEval(`<<run Dynamic.render('${this.mode === 'holdem' ? 'deadwood-reblooms-holdem-panel' : 'deadwood-reblooms-three-card-panel'}')>>`);
      } else this.core.SugarCube.Engine.play(action === 'cashout' ? casinoPassage : passage);
    }
  }

  private cards(parent: HTMLElement, cards: readonly PlayingCard[], visible: boolean, placeholders = 0, peek = false): void {
    const displayed: (PlayingCard | null)[] = cards.length ? [...cards] : Array.from({ length: placeholders }, () => null);
    for (const [index, card] of displayed.entries()) {
      const { image, ready } = cardImage(card, !visible && !(peek && index === 0));
      this.loads.push(ready);
      parent.append(image);
      this.images.push(image);
    }
  }

  public ready(animate: boolean): HTMLElement {
    void cardReady(
      this.root,
      this.loads,
      animate
        ? () =>
            this.images.map((image, i) =>
              image.animate(
                [
                  { opacity: 0, transform: 'translateY(-6px)' },
                  { opacity: 1, transform: 'translateY(0)' }
                ],
                { duration: 180, delay: i * 25 }
              )
            )
        : undefined
    );
    return this.root;
  }
}

export function holdemView(core: typeof maplebirch, game: Holdem, privateTable = false, cashTable?: CashTableView): HTMLElement {
  return new TableView(core, privateTable ? 'private' : game.watching ? 'watch' : 'holdem', game, cashTable).ready(game.active);
}

export function threeCardView(core: typeof maplebirch, game: ThreeCard): HTMLElement {
  return new TableView(core, 'three', game).ready(game.state.phase === 'player');
}
