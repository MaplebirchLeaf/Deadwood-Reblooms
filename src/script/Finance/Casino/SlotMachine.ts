export default function SlotMachine(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.defineS('deadwood-reblooms-slot-machine', () => {
    const slots = maplebirch.get('Finance')?.casino.slots;
    if (!slots) return;
    const { symbols: slotSymbols } = slots.rules;
    const currentPassage = maplebirch.passage.title;
    const root = maplebirch.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-slot-layout>>').getElementById('deadwood-reblooms-slot-machine')!;
    const reels = root.querySelector<HTMLElement>('.deadwood-reblooms-slot-reels')!;
    const result = root.querySelector('.deadwood-reblooms-slot-result')!;
    const spin = root.querySelector<HTMLButtonElement>('.deadwood-reblooms-slot-spin')!;
    spin.addEventListener('click', () => {
      if (spin.disabled || !slots.canPlay) return;
      spin.disabled = true;
      maplebirch.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-slot-spin>>');
      // 时间事件若已带走玩家，不把强制事件覆盖成机台页面。
      if (maplebirch.passage.title === currentPassage) maplebirch.SugarCube.Engine.play(currentPassage);
    });
    const animate = slots.animateNext && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    slots.animateNext = false;
    const showResult = () => {
      result.replaceChildren(maplebirch.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-slot-result>>'));
      spin.disabled = !slots.canPlay;
    };
    if (!V.options.images) {
      reels.remove();
      showResult();
      return root;
    }
    const images = Promise.all([...slotSymbols.map(symbol => `img/misc/icon/casino/slots/${symbol.image}.png`), 'img/misc/icon/casino/slots/panel.png'].map(path => loadImage(path)));

    const startAnimations: (() => Animation)[] = [];
    V.Finance.casino.slots.reels.forEach((index, axis) => {
      const reel = document.createElement('div');
      reel.className = 'deadwood-reblooms-slot-reel';
      const strip = document.createElement('div');
      const sequence = animate ? [...Array.from({ length: 12 }, (_, n) => (n + axis) % slotSymbols.length), index] : [index];
      for (const symbol of sequence) {
        const cell = document.createElement('span');
        const icon = document.createElement('img');
        icon.width = icon.height = 30;
        icon.alt = '';
        icon.draggable = false;
        icon.dataset.symbol = String(symbol);
        cell.append(icon);
        strip.append(cell);
      }
      reel.append(strip);
      reels.append(reel);
      if (animate) {
        strip.style.transform = 'translateY(-528px)';
        startAnimations.push(() => strip.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-528px)' }], { duration: 650 + axis * 350, easing: 'cubic-bezier(.15,.65,.25,1)' }));
      }
    });
    void images
      .then(sources => {
        for (const icon of reels.querySelectorAll<HTMLImageElement>('img')) {
          const source = sources[Number(icon.dataset.symbol)];
          if (typeof source !== 'string') throw new Error('Slot symbol image is unavailable.');
          icon.src = source;
        }
        const panel = sources[slotSymbols.length];
        if (typeof panel === 'string') reels.style.backgroundImage = `url("${panel}")`;
        if (!animate) return showResult();
        result.textContent = lanSwitch('The reels are turning…', '转轮正在转动……');
        // 节点插入并取得贴图后再启动，避免未插入的动画提前结束。
        requestAnimationFrame(() => {
          if (!root.isConnected) return;
          void Promise.all(startAnimations.map(start => start().finished.catch(() => undefined))).then(() => {
            if (root.isConnected) showResult();
          });
        });
      })
      .catch(error => {
        reels.remove();
        console.warn('Slot machine images could not be loaded:', error);
        showResult();
      });
    return root;
  });
}
