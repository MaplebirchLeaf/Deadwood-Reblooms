import type Countryside from '../../../modules/Countryside';
import type { MushroomBed } from '../../../modules/Countryside/Mushrooms';
import type { BedPlant } from '../../../modules/constants/countryside';
import image, { weeds } from './Image';

export default class BedView {
  public readonly root = document.createElement('div');
  private readonly detail = document.createElement('div');
  private readonly plots: HTMLButtonElement[];

  public constructor(
    private readonly countryside: Countryside,
    private readonly kind: 'berries' | 'mushrooms',
    beds: Countryside['berries'] | MushroomBed
  ) {
    const mushrooms = kind === 'mushrooms';
    const grid = document.createElement('div');
    grid.className = 'deadwood-reblooms-orchard-grid';
    grid.setAttribute('role', 'group');
    grid.setAttribute('aria-label', mushrooms ? lanSwitch('Mushroom bed', '菌床') : lanSwitch('Berry beds', '浆果畦'));
    this.root.id = 'deadwood-reblooms-bed-map';
    this.root.classList.toggle('deadwood-reblooms-mushroom-bed', mushrooms);
    this.detail.className = 'deadwood-reblooms-orchard-detail';
    this.detail.setAttribute('aria-live', 'polite');
    beds.advance();
    this.plots = beds.state.plots.map((plant, index) => this.plot(plant, index));
    grid.append(...this.plots);
    this.root.append(grid, this.detail);
    const selected = mushrooms ? 0 : countryside.berries.state.selected;
    this.select(this.plots[selected] ? selected : 0);
  }

  private plot(plant: BedPlant<string> | null, index: number): HTMLButtonElement {
    const mushrooms = this.kind === 'mushrooms';
    const cleared = mushrooms || this.countryside.berries.cleared(index);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'deadwood-reblooms-orchard-plot';
    button.dataset.bedPlot = String(index);
    button.classList.toggle('watered', !!plant?.water);
    button.setAttribute('aria-pressed', 'false');
    const name = mushrooms ? lanSwitch('Log', '倒木') : lanSwitch(`Bed ${index + 1}`, `第 ${index + 1} 畦`);
    const empty = mushrooms ? lanSwitch('Unplanted', '未接种') : cleared ? lanSwitch('Empty', '空地') : lanSwitch('Overgrown', '未开垦');
    const description = plant && mushrooms ? lanSwitch('Inoculated', '已接种') : plant ? setup.foodstuff[plant.type].singular : empty;
    const status = plant?.ripe ? lanSwitch(`Ready to pick × ${plant.ripe}`, `可采收 × ${plant.ripe}`) : plant && (plant.water ? lanSwitch('Damp', '湿润') : lanSwitch('Dry', '干了'));
    button.setAttribute('aria-label', [name, description, status].filter(Boolean).join(' · '));
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      this.select(index);
      // 图上的选中项换了一组行动链接，按原版规则重排数字快捷键。
      if (this.root.isConnected) this.countryside.core.SugarCube.Wikifier.wikifyEval('<<numberify ".passage">>');
    });

    if (V.options.images === 1) {
      if (mushrooms) button.append(image(plant?.ripe ? 'img/misc/countryside/fallen-log-ripe.png' : 'img/misc/countryside/fallen-log.png', 'deadwood-reblooms-plot-art'));
      else if (plant) button.append(image(plant.type === 'strawberry' ? 'img/misc/icon/countryside/strawberry-bed.png' : 'img/misc/icon/countryside/berry-canes.png'));
      else if (!cleared) button.append(image(weeds, 'deadwood-reblooms-plot-art'));
      if (!mushrooms && plant?.ripe) {
        const crop = image(`img/misc/icon/tending/${setup.foodstuff[plant.type].icon}`);
        crop.className = 'deadwood-reblooms-orchard-fruit';
        button.append(crop);
      }
    } else button.textContent = [name, description].join(' · ');
    if (plant?.ripe) {
      const count = document.createElement('span');
      count.className = 'deadwood-reblooms-orchard-count';
      count.textContent = String(plant.ripe);
      count.setAttribute('aria-hidden', 'true');
      button.append(count);
    }
    return button;
  }

  private select(index: number): void {
    this.plots.forEach((plot, i) => plot.setAttribute('aria-pressed', String(i === index)));
    const mushrooms = this.kind === 'mushrooms';
    if (!mushrooms) this.countryside.berries.state.selected = index;
    const detail = mushrooms ? '<<deadwood-reblooms-mushroom-bed>>' : `<<deadwood-reblooms-berry-bed ${index}>>`;
    this.detail.replaceChildren(this.countryside.core.SugarCube.Wikifier.wikifyEval(detail));
  }
}
