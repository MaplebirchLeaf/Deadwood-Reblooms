import { pubCardPassages, pubPassage } from '@/module/StreetLife/PubCards';
import BlackjackView from '../Finance/Casino/BlackjackView';
import { holdemView } from '../Finance/Casino/PokerView';

function runPubCardAction(action: () => boolean): boolean {
  const previousFlag = window.ironmanFlag;
  window.ironmanFlag = true;
  try {
    return action();
  } finally {
    if (previousFlag === undefined) delete window.ironmanFlag;
    else window.ironmanFlag = previousFlag;
  }
}

export default function PubCards(core: typeof maplebirch): void {
  const { cards } = core.get('StreetLife')!;
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-pub-card-menu', passage: pubPassage });

  for (const game of ['blackjack', 'holdem'] as const) {
    const passage = pubCardPassages[game];
    core.tool.defineS('deadwood-reblooms-pub-' + game + '-table', () => {
      if (!cards.atTable(game)) return;
      const revision = cards.revision;
      const act = (name: string, amount: number): boolean => {
        if (!V.nextPassage && !runPubCardAction(() => cards.action(game, name, amount, revision))) return false;
        if (core.passage.title !== passage) return true;
        const destination = cards.session && name !== 'cashout' ? passage : pubPassage;
        if (V.nextPassage) {
          const pending = V.nextPassage;
          V.nextPassageIntended = destination;
          delete V.nextPassage;
          core.SugarCube.Engine.play(pending);
        } else core.SugarCube.Engine.play(destination);
        return true;
      };
      return game === 'blackjack'
        ? new BlackjackView(core, cards.blackjack, { context: 'pub', action: (name, value) => act(name, Number(value)) }).root
        : holdemView(core, cards.holdem, false, { widget: "<<deadwood-reblooms-poker-holdem-view 'pub'>>", action: act });
    });
  }

  core.on(':passagestart', ({ title }) => {
    const game = V.StreetLife?.pub_cards?.session?.game;
    if (game && title !== pubCardPassages[game]) runPubCardAction(() => cards.close());
  });
}
