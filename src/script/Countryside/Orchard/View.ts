import type Orchard from '@/module/Countryside/Orchard';
import type { OrchardSite, OrchardTool, OrchardReceipt } from '@/module/Countryside/Orchard';
import image, { weeds } from '../Planting/Image';
import { species, fruiting_days, harvest_batches, orchard_sites, off_season_yield_multiplier } from '@/module/Countryside/Orchard/Species';

const seasons: Record<string, [string, string]> = {
  spring: ['Spring', '春季'],
  summer: ['Summer', '夏季'],
  autumn: ['Autumn', '秋季'],
  winter: ['Winter', '冬季']
};

export default class OrchardView {
  public readonly root: HTMLElement;
  public readonly clearingTime: number;
  public readonly notice?: OrchardReceipt;
  public readonly batches = harvest_batches;
  public readonly fruitingDays = fruiting_days;
  public readonly offSeason = Math.round(off_season_yield_multiplier * 100);
  public readonly stages = [lanSwitch('Seedling', '幼苗'), lanSwitch('Sapling', '树苗'), lanSwitch('Mature tree', '成树')];
  private readonly panel: HTMLElement;
  private readonly plots: HTMLButtonElement[];

  public constructor(
    public readonly orchard: Orchard,
    public readonly site: OrchardSite
  ) {
    this.notice = orchard.notice;
    this.clearingTime = orchard_sites[site].clearing_minutes;
    const { state: garden } = orchard;
    const plots = garden[site].slice(0, orchard.plotLimit(site));
    const opened = plots.filter((_, i) => orchard.cleared(site, i)).length;
    const dry = plots.filter(tree => tree?.moisture === 0).length;
    const ready = plots.filter(tree => orchard.ripe(tree)).length;
    this.root = orchard.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-orchard-layout ${opened} ${plots.length} ${dry} ${ready}>>`).getElementById('deadwood-reblooms-orchard')!;
    const grid = this.root.querySelector('.deadwood-reblooms-orchard-grid')!;
    const tray = this.root.querySelector<HTMLElement>('.deadwood-reblooms-orchard-tools')!;
    tray.ondragstart = event => event.preventDefault();
    this.panel = this.root.querySelector('#deadwood-reblooms-orchard-panel')!;
    const images = V.options.images === 1;
    this.plots = plots.map((tree, index) => {
      const cleared = orchard.cleared(site, index);
      const stage = orchard.stage(tree);
      const soil = garden.soil[site][index];
      const label = `${index + 1} · ${tree ? `${lanSwitch(species[tree.species].name)} · ${this.stages[stage]}` : cleared ? lanSwitch('Empty', '空地') : lanSwitch('Overgrown', '未开垦')}`;
      const button = document.createElement('button');
      button.type = 'button';
      button.onclick = () => this.useTool(index);
      button.dataset.orchardTree = String(index);
      button.className = 'deadwood-reblooms-orchard-plot';
      button.classList.toggle('deadwood-reblooms-watered', !!tree?.moisture);
      button.classList.toggle('deadwood-reblooms-fertilised', cleared && (!!tree?.fertiliser || soil.quality > soil.base_quality));
      const amount = tree && orchard.ripe(tree) ? tree.fruit.reduce((total, crop) => total + crop.amount, 0) : 0;
      const status = amount ? lanSwitch(`Ready to pick × ${amount}`, `可采收 × ${amount}`) : tree && !tree.moisture && lanSwitch('Dry', '干了');
      button.setAttribute('aria-label', status ? `${label} · ${status}` : label);
      if (!images) return button;
      if (tree) {
        const key = (['seedling', 'sapling', 'mature'] as const)[stage];
        button.append(image(species[tree.species].images[key], 'deadwood-reblooms-plot-art'));
        if (amount) {
          const type = tree.fruit.some(crop => crop.type === 'blood_lemon') ? 'blood_lemon' : tree.fruit[0].type;
          button.append(image(`img/misc/icon/tending/${setup.foodstuff[type].icon}`, 'deadwood-reblooms-orchard-fruit', amount));
        }
      } else if (!cleared) button.append(image(weeds, 'deadwood-reblooms-plot-art'));
      return button;
    });
    grid.append(...this.plots);
    const plant = tray.querySelector<HTMLButtonElement>('[data-tool="plant"]')!;
    const refreshSeed = () => {
      plant.disabled = !orchard.canWork || !opened || !orchard.canPlant(garden.seed);
      if (!images) return;
      plant.querySelector('img')?.remove();
      plant.prepend(image(species[garden.seed].images.seedling));
    };
    refreshSeed();
    this.panel.addEventListener('change', () => {
      refreshSeed();
      this.showPlot();
      this.panel.querySelector('select')?.focus({ preventScroll: true });
    });

    let ghost: HTMLElement | null = null;
    const endDrag = () => {
      ghost?.remove();
      ghost = null;
    };
    orchard.core.once(':passageinit', endDrag);
    const tools = tray.querySelectorAll<HTMLButtonElement>('button[data-tool]');
    for (const button of tools) {
      const tool = button.dataset.tool as OrchardTool;
      if (tool !== 'plant') button.disabled = !orchard.canWork || (!opened && tool !== 'shovel') || (tool === 'fertiliser' && V.fertiliser.current < 1);
      const selectTool = () => {
        garden.tool = tool;
        for (const item of tools) item.setAttribute('aria-pressed', String(item === button));
        if (this.panel.querySelector('[data-confirm], [data-failed]')) this.showPlot();
      };
      button.setAttribute('aria-pressed', String(garden.tool === tool));
      button.onclick = event => {
        if (!event.detail) selectTool();
      };
      button.addEventListener('pointerdown', event => {
        if (button.disabled || !event.isPrimary) return;
        selectTool();
        button.setPointerCapture(event.pointerId);
        const icon = button.querySelector('img');
        if (!icon) return;
        ghost = icon.cloneNode() as HTMLImageElement;
        ghost.id = 'deadwood-reblooms-orchard-drag';
        document.body.append(ghost);
        ghost.style.left = `${event.clientX - 15}px`;
        ghost.style.top = `${event.clientY - 15}px`;
      });
      button.addEventListener('pointermove', event => {
        if (!ghost || !button.hasPointerCapture(event.pointerId)) return;
        ghost.style.left = `${event.clientX - 15}px`;
        ghost.style.top = `${event.clientY - 15}px`;
      });
      button.addEventListener('pointerup', event => {
        if (!button.hasPointerCapture(event.pointerId)) return;
        endDrag();
        const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-orchard-tree]');
        if (hit && grid.contains(hit)) {
          this.useTool(Number(hit.dataset.orchardTree));
        }
      });
      button.addEventListener('lostpointercapture', endDrag);
    }
    this.showPlot();
  }

  public seasonNames(keys: string[]): string {
    return keys.map(key => lanSwitch(...seasons[key])).join(' / ');
  }

  public showPlot(message: '' | 'confirm' | 'failed' = ''): void {
    const index = Math.clamp(this.orchard.state.selected, 0, this.plots.length - 1);
    this.plots.forEach((plot, i) => plot.setAttribute('aria-pressed', String(i === index)));
    T.orchard_view = this;
    try {
      this.panel.replaceChildren(this.orchard.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-orchard-details _orchard_view ${index} '${message}'>>`));
    } finally {
      delete T.orchard_view;
    }
    if (this.root.isConnected) this.orchard.core.SugarCube.Wikifier.wikifyEval('<<numberify ".passage">>');
  }

  private useTool(index: number): void {
    const { state: garden } = this.orchard;
    garden.selected = index;
    if ((garden.tool === 'plant' && !this.orchard.canPlant(garden.seed)) || (!this.orchard.cleared(this.site, index) && (garden.tool !== 'shovel' || index !== this.orchard.nextPlot(this.site)))) {
      this.showPlot();
    } else if (garden.tool === 'shovel' && garden[this.site][index]) this.showPlot('confirm');
    else this.tend(index, garden.tool);
  }

  public tend(index: number, tool: OrchardTool, helped = false): void {
    const { orchard, site } = this;
    const { core } = orchard;
    const passage = core.passage.title;
    const minutes = orchard.act(site, index, tool, helped);
    if (!minutes) return this.showPlot('failed');
    // 操作时间走原版 pass，避免自建时钟漏掉日程、天气和跨日事件。
    const clearing = orchard.notice?.clearing !== undefined;
    core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-garden-work ${minutes} '${clearing ? 'clear' : 'tend'}'>>`);
    if (core.passage.title !== passage) {
      orchard.notice = undefined;
      return;
    }
    if (orchard.notice?.clearing === 0) orchard.state.selected = index;
    if (site === 'farm' && orchard.farmInterrupted) {
      core.SugarCube.Engine.play('Farm Work');
      return;
    }
    orchard.notice ??= { tool };
    core.SugarCube.Engine.play(orchard_sites[site].home_passage ?? (site === 'shrine' ? 'Deadwood Reblooms Raven Shrine Garden' : 'Deadwood Reblooms Orchard'));
  }
}
