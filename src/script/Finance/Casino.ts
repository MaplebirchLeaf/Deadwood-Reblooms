import SlotMachine from './Casino/SlotMachine';
import Blackjack from './Casino/Blackjack';
import { holdemView, threeCardView } from './Casino/PokerView';
import { sicBoView } from './Casino/SicBoView';
import Marlow from './Casino/Marlow';

export default function Casino(maplebirch: typeof window.maplebirch): void {
  SlotMachine(maplebirch);
  Blackjack(maplebirch);
  const { casino } = maplebirch.get('Finance')!;

  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-casino-arcade', passage: 'Arcade' });

  maplebirch.tool.patch.location.configure(
    'deadwood_reblooms_casino',
    {
      folder: 'casino',
      base: {
        default: { condition: () => casino.open && !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
        snow: { condition: () => casino.open && Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
        night: { condition: () => casino.open && !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
        snowNight: { condition: () => casino.open && Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' },
        closed: { condition: () => !casino.open && !Weather.isSnow && !Weather.lightsOn, image: 'closed.png' },
        snowClosed: { condition: () => !casino.open && Weather.isSnow && !Weather.lightsOn, image: 'snow-closed.png' },
        closedNight: { condition: () => !casino.open && !Weather.isSnow && Weather.lightsOn, image: 'closed-night.png' },
        snowClosedNight: { condition: () => !casino.open && Weather.isSnow && Weather.lightsOn, image: 'snow-closed-night.png' }
      },
      emissive: { image: 'emissive.png', condition: () => casino.open && Weather.lightsOn, color: '#dcb170dd', size: 4, intensity: 0.7 },
      weather: { fogDistributionCurve: 1, rainSplashEnabled: true, fogEnabled: true, groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } } }
    },
    { overwrite: true }
  );

  maplebirch.tool.defineS('deadwood-reblooms-holdem-table', () => holdemView(maplebirch, casino.holdem));
  maplebirch.tool.defineS('deadwood-reblooms-casino-watch-table', () => holdemView(maplebirch, casino.watch));
  maplebirch.tool.defineS('deadwood-reblooms-three-card-table', () => threeCardView(maplebirch, casino.threeCard));
  maplebirch.tool.defineS('deadwood-reblooms-sic-bo-stage', () => sicBoView(casino.sicBo));

  Marlow(maplebirch);
}
