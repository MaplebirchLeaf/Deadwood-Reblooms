import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

declare const Links: { generate(): void };

export default function (maplebirch: MaplebirchCore): void {
  // 原版编号早于链接区域挂载，只有实际插入操作时才重新收集快捷键。
  const { defaultConfig } = maplebirch.tool.link;
  const previous = defaultConfig.onAfterApply;
  defaultConfig.onAfterApply = (applied, config) => {
    previous?.(applied, config);
    if (applied && document.querySelector(':is(#beforeLinkZone, #afterLinkZone, [data-link-zone-position]) .link-internal')) Links.generate();
  };

  maplebirch.tool.addTo('Options', 'deadwood-reblooms-options');
  maplebirch.tool.addTo('Cheats', 'deadwood-reblooms-cheat');
  maplebirch.tool.addTo('Statistics', 'deadwood-reblooms-statistics');
  maplebirch.tool.addTo('MenuBig', () =>
    V.options.maplebirch.modhint === 'desktop' ? "<<lanButton 'Deadwood Reblooms' 'upper'>><<run maplebirch.get(\"DeadwoodReblooms\").open()>><</lanButton>>" : ''
  );
  maplebirch.tool.addTo(
    'HintMobile',
    () =>
      V.options.maplebirch.modhint === 'mobile' && V.options.sidebarStats !== 'disabled'
        ? `<button type="button" class="saveMenuButton w-100 p-0 deadwood-reblooms-mobile" @aria-label='maplebirch.t("Deadwood Reblooms")' onclick='maplebirch.get("DeadwoodReblooms").open()'></button>`
        : '',
    () => {
      if (!V.options.maplebirch.mobile_history || !maplebirch.SugarCube.Config.history.controls) return '';
      const backward = document.getElementById('history-backward') as HTMLButtonElement | null;
      if (!backward) return '';
      return `<button id="deadwood-reblooms-mobile-history" type="button" class="stat w-100 deadwood-reblooms-mobile-history"
        ${backward.disabled ? 'disabled aria-disabled="true"' : ''} onclick="document.getElementById('history-backward')?.click()"><span class="fa" aria-hidden="true">&#xe825;</span></button>`;
    }
  );
  if (maplebirch.get('Finance') || maplebirch.get('Transport')) {
    // 原版用 $passage 作菜谱标题和烹饪后的返回地址。这里只改标题。
    maplebirch.tool.macro.after(
      'kitchenDisplay',
      function () {
        if (V.passage === 'Deadwood Reblooms Property Kitchen' || V.passage === 'Deadwood Reblooms Transport Galley')
          $(this.output).find('.kitchenJournal > summary .numbered-label-text').text(lanSwitch('Kitchen', '厨房'));
      },
      ':storyinit'
    );
  }
  maplebirch.char.use(
    'post',
    options => {
      if (V.options.maplebirch.hideEarSlimeParasites !== true) return;
      if (options.breasts_parasite === 'parasite') options.breasts_parasite = '';
      if (options.penis_parasite?.startsWith('ear-slime-')) options.penis_parasite = '';
      if (options.clit_parasite === 'parasite') options.clit_parasite = '';
      options.ear_slime_panties = '';
    },
    'main'
  );
  maplebirch.tool.macro.after(
    'mobileStatsColor',
    function () {
      const [key] = this.args;
      if (V.options.maplebirch.mobile_status_bars && typeof key === 'string' && this.contextHas(context => context.name === 'mobileStats')) {
        const marker = document.createElement('template');
        marker.dataset.deadwoodRebloomsStat = key;
        this.output.append(marker);
      }
    },
    ':storyinit'
  );
  maplebirch.tool.addTo('MobileStats', () => {
    if (!V.options.maplebirch.mobile_status_bars) return '';
    queueMicrotask(() => {
      if (!V.options.maplebirch.mobile_status_bars) return;
      const mobile = document.getElementById('mobileStats');
      if (!mobile) return;
      for (const marker of mobile.querySelectorAll<HTMLTemplateElement>('template[data-deadwood-reblooms-stat]')) {
        const label = marker.nextElementSibling?.querySelector<HTMLElement>(':scope > mouse.tooltip-centertop');
        const statKey = marker.dataset.deadwoodRebloomsStat;
        marker.remove();
        const stat = label?.parentElement;
        if (!statKey || !label || !stat || stat.querySelector('.meter, .rightMeter')) continue;
        const name = statKey === 'fatigue' ? 'tiredness' : statKey;
        const source = document.getElementById(`${name}caption`)?.querySelector<HTMLElement>('.meter, .rightMeter');
        if (!source) continue;
        label.dataset.deadwoodRebloomsStat = statKey;
        const meter = source.cloneNode(true) as HTMLElement;
        meter.className = 'meter position-absolute deadwood-reblooms-mobile-status-bar';
        meter.removeAttribute('id');
        for (const child of meter.querySelectorAll('[id]')) child.removeAttribute('id');
        meter.setAttribute('role', 'meter');
        meter.setAttribute('aria-label', label.querySelector('span')?.textContent?.trim() ?? '');
        meter.setAttribute('aria-valuemin', '0');
        meter.setAttribute('aria-valuemax', '100');
        const width = Number.parseFloat(meter.querySelector<HTMLElement>('div')?.style.width ?? '0');
        meter.setAttribute('aria-valuenow', String(Number.isFinite(width) ? Math.clamp(width, 0, 100) : 0));
        stat.append(meter);
        stat.classList.add('position-relative');
      }
    });
    return '';
  });
}
