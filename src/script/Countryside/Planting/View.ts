import type Countryside from '@/module/Countryside';
import type { BerryBed } from '@/module/Countryside/Berries';
import type { MushroomBed, WoodlandSite } from '@/module/Countryside/Mushrooms';
import type { BedPlant } from '@/module/Countryside/Beds';
import image, { weeds } from './Image';

type PlantingMap = { kind: 'berries'; beds: BerryBed } | { kind: 'mushrooms'; beds: MushroomBed; site?: WoodlandSite };

export default class BedView {
  public readonly root = document.createElement('div');
  private readonly detail = document.createElement('div');
  private readonly plots: HTMLButtonElement[];

  public constructor(
    private readonly countryside: Countryside,
    private readonly map: PlantingMap
  ) {
    const { kind, beds } = map;
    const mushrooms = kind === 'mushrooms';
    const grid = document.createElement('div');
    grid.className = 'deadwood-reblooms-orchard-grid';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', mushrooms ? lanSwitch('Mushroom bed', '菌床') : lanSwitch('Berry beds', '浆果畦'));
    this.root.id = kind === 'berries' && beds.garden ? `deadwood-reblooms-berry-garden-${beds.garden}` : 'deadwood-reblooms-bed-map';
    this.root.className = 'deadwood-reblooms-bed-map';
    this.root.classList.toggle('deadwood-reblooms-mushroom-bed', mushrooms);
    this.detail.className = 'deadwood-reblooms-orchard-detail';
    this.detail.setAttribute('aria-live', 'polite');
    beds.advance();
    this.plots = beds.state.plots.map((plant, index) => this.plot(plant, index));
    grid.append(...this.plots);
    this.root.append(grid, this.detail);
    const selected = mushrooms ? 0 : beds.state.selected;
    this.select(this.plots[selected] ? selected : 0);
  }

  private plot(plant: BedPlant<string> | null, index: number): HTMLButtonElement {
    const { kind, beds } = this.map;
    const mushrooms = kind === 'mushrooms';
    const cleared = mushrooms || beds.cleared(index);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'deadwood-reblooms-orchard-plot';
    button.dataset.bedPlot = String(index);
    button.classList.toggle('deadwood-reblooms-watered', !!plant?.water);
    button.setAttribute('aria-pressed', 'false');
    const name = mushrooms ? lanSwitch('Log', '倒木') : lanSwitch(`Bed ${index + 1}`, `第 ${index + 1} 畦`);
    const empty = mushrooms ? lanSwitch('Unplanted', '未接种') : cleared ? lanSwitch('Empty', '空地') : lanSwitch('Overgrown', '未开垦');
    const description = plant && mushrooms ? lanSwitch('Inoculated', '已接种') : plant ? setup.foodstuff[plant.type].singular : empty;
    const amount = plant?.ripe && mushrooms ? beds.harvestYield(plant.ripe) : plant?.ripe;
    const status = amount ? lanSwitch(`Ready to pick × ${amount}`, `可采收 × ${amount}`) : plant && (plant.water ? lanSwitch('Damp', '湿润') : lanSwitch('Dry', '干了'));
    button.setAttribute('aria-label', [name, description, status].filter(Boolean).join(' · '));
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      this.select(index);
      // 图上的选中项换了一组行动链接，按原版规则重排数字快捷键。
      if (this.root.isConnected) this.countryside.core.SugarCube.Wikifier.wikifyEval('<<numberify ".passage">>');
    });

    if (V.options.images === 1) {
      if (mushrooms) button.append(image(plant?.ripe ? 'img/misc/countryside/fallen-log-ripe.png' : 'img/misc/countryside/fallen-log.png', 'deadwood-reblooms-plot-art'));
      else if (plant?.type === 'gooseberry' || plant?.type === 'blackcurrant') {
        const stage = plant.ripe ? 'ripe' : plant.growth_left > beds.config.crops[plant.type].regrowth_days ? 'sprout' : 'bush';
        button.append(image(`img/misc/icon/countryside/${plant.type}-${stage}.png`));
      } else if (plant) button.append(image(plant.type === 'strawberry' ? 'img/misc/icon/countryside/strawberry-bed.png' : 'img/misc/icon/countryside/berry-canes.png'));
      else if (!cleared) button.append(image(weeds, 'deadwood-reblooms-plot-art'));
      if (!mushrooms && plant?.ripe) {
        const crop = image(`img/misc/icon/tending/${setup.foodstuff[plant.type].icon}`);
        crop.className = 'deadwood-reblooms-orchard-fruit';
        button.append(crop);
      }
    } else button.textContent = [name, description].join(' · ');
    if (amount) {
      const count = document.createElement('span');
      count.className = 'deadwood-reblooms-orchard-count';
      count.textContent = String(amount);
      count.setAttribute('aria-hidden', 'true');
      button.append(count);
    }
    return button;
  }

  private select(index: number): void {
    this.plots.forEach((plot, i) => plot.setAttribute('aria-pressed', String(i === index)));
    const { kind, beds } = this.map;
    let detail: string;
    if (kind === 'berries') {
      beds.state.selected = index;
      detail = `<<deadwood-reblooms-berry-bed ${index} ${JSON.stringify(beds.garden ?? null)}>>`;
    } else detail = `<<deadwood-reblooms-mushroom-bed ${JSON.stringify(this.map.site ?? null)}>>`;
    this.detail.replaceChildren(this.countryside.core.SugarCube.Wikifier.wikifyEval(detail));
  }
}
