import type SicBo from '../../../module/Finance/Casino/SicBo';
import { cardReady } from './PlayingCards';

/** Displays settled dice only; the passage owns rolling and settlement. */
export function sicBoView(game: SicBo): HTMLElement | undefined {
  const animate = game.animateNext && V.Finance.casino.sic_bo.dice.length === 3;
  game.animateNext = false;
  if (!V.options.images) return;
  const stage = document.createElement('div');
  stage.className = 'deadwood-reblooms-sic-bo-stage';
  stage.setAttribute('role', 'img');
  const dice = [...V.Finance.casino.sic_bo.dice];
  stage.setAttribute('aria-label', lanSwitch(dice.length ? `Dice: ${dice.join(', ')}` : 'Dice cup: waiting for bets', dice.length ? `骰子：${dice.join('、')}` : '骰盅：等待下注'));
  stage.dataset.reveal = animate ? 'pending' : 'ready';
  stage.dataset.empty = String(!dice.length);
  const loads: Promise<unknown>[] = [];
  const picture = (path: string, size: number) => {
    const img = new Image(size, size);
    img.alt = '';
    img.draggable = false;
    loads.push(
      Promise.resolve(loadImage(path))
        .then(source => {
          if (!source) return img.remove();
          img.src = source;
          return img.decode();
        })
        .catch(() => img.remove())
    );
    return img;
  };
  const cup = picture('img/misc/icon/casino/dice/cup.png', 48);
  const tray = document.createElement('div');
  tray.className = 'deadwood-reblooms-sic-bo-tray';
  dice.forEach(value => tray.append(picture(`img/misc/icon/casino/dice/${value}.png`, 30)));
  stage.append(cup, tray);
  void (async () => {
    // The macro appends this node after the current synchronous call returns.
    await Promise.resolve();
    const controls = stage.closest<HTMLElement>('#deadwood-reblooms-sic-bo');
    if (!controls) {
      stage.dataset.reveal = 'ready';
      return;
    }
    const motion = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!motion) stage.dataset.reveal = 'ready';
    try {
      await cardReady(
        controls,
        loads,
        motion
          ? () => {
              const shake = cup.animate(
                [
                  { transform: 'translateX(0)' },
                  { transform: 'translateX(-5px) rotate(-5deg)' },
                  { transform: 'translateX(5px) rotate(5deg)' },
                  { transform: 'translateX(-4px) rotate(-3deg)' },
                  { transform: 'translateX(0)' }
                ],
                { duration: 500 }
              );
              const reveal = tray.animate([{ opacity: 0 }, { opacity: 1 }], { delay: 500, duration: 160, fill: 'backwards' });
              stage.dataset.reveal = 'ready';
              const settle = Array.from(tray.children).map((die, i) =>
                die.animate([{ transform: 'translateY(-12px) rotate(-8deg)' }, { transform: 'translateY(2px) rotate(3deg)' }, { transform: 'none' }], {
                  delay: 500 + i * 70,
                  duration: 280,
                  fill: 'backwards'
                })
              );
              return [shake, reveal, ...settle];
            }
          : undefined
      );
    } finally {
      stage.dataset.reveal = 'ready';
    }
  })();
  return stage;
}
