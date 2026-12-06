import type Orchard from '../../../modules/Countryside/Orchard';
import type { OrchardSite, OrchardTool, OrchardReceipt } from '../../../modules/constants/countryside';
import image, { weeds } from '../Planting/Image';
import {
  species,
  harvest_tiers,
  fruiting_days,
  harvest_batches,
  orchard_sites,
  clearing_step_minutes,
  off_season_yield_multiplier,
  type OrchardSpecies,
  type OrchardFruit
} from '../../../modules/Countryside/Orchard/Species';

const tools: readonly [OrchardTool, string, string][] = [
  ['plant', 'Plant', '播种'],
  ['water', 'Water', '浇水'],
  ['fertiliser', 'Fertilise', '施肥'],
  ['harvest', 'Pick', '采收'],
  ['shovel', 'Shovel', '铲子']
];

const seasons: Record<string, [string, string]> = {
  spring: ['Spring', '春季'],
  summer: ['Summer', '夏季'],
  autumn: ['Autumn', '秋季'],
  winter: ['Winter', '冬季']
};

function fruitName(type: OrchardFruit): string {
  return type === 'blood_lemon' ? lanSwitch('Blood lemon', '血柠') : lanSwitch(species[type].name[0], species[type].name[1]);
}

/** 沿用原版 foodstufficon 的食品图标目录。 */
function fruitImage(type: OrchardFruit): HTMLImageElement {
  const food = setup.foodstuff[type];
  return image(`img/misc/icon/tending/${food.icon}`);
}

export default class OrchardView {
  private readonly grid = document.createElement('div');
  private readonly detail = document.createElement('div');
  private readonly tray = document.createElement('div');
  private readonly supplies = document.createElement('div');
  private readonly summary = document.createElement('div');
  private readonly notice?: OrchardReceipt;
  private get selected(): number {
    return Math.max(0, Math.min(this.orchard.state.selected, this.orchard.plotLimit(this.site) - 1));
  }

  private set selected(value: number) {
    this.orchard.state.selected = value;
  }

  private get tool(): OrchardTool {
    return this.orchard.state.tool;
  }

  private set tool(value: OrchardTool) {
    this.orchard.state.tool = value;
  }

  private pending: number | null = null;

  public constructor(
    private readonly orchard: Orchard,
    private readonly site: OrchardSite,
    root: HTMLElement
  ) {
    this.notice = orchard.notice;
    root.id = 'deadwood-reblooms-orchard';
    this.grid.className = 'deadwood-reblooms-orchard-grid';
    this.tray.className = 'deadwood-reblooms-orchard-tools';
    this.detail.className = 'deadwood-reblooms-orchard-detail';
    this.detail.setAttribute('aria-live', 'polite');
    const scene = document.createElement('div');
    scene.className = 'deadwood-reblooms-orchard-scene';
    scene.append(this.grid, this.tray);
    this.supplies.className = 'deadwood-reblooms-orchard-supplies';
    this.summary.className = 'deadwood-reblooms-orchard-summary';
    root.append(scene, this.summary, this.detail, this.supplies);
    for (const [tool, en, cn] of tools) {
      let dropped = false;
      const button = this.button(lanSwitch(en, cn), () => {
        if (dropped) {
          dropped = false;
          return;
        }
        this.tool = tool;
        this.pending = null;
        this.render();
      });
      button.dataset.tool = tool;
      const label = document.createElement('span');
      label.textContent = lanSwitch(en, cn);
      button.replaceChildren(this.toolIcon(tool), label);
      button.setAttribute('aria-pressed', String(tool === this.tool));
      this.tray.append(button);
      let ghost: HTMLElement | null = null;
      button.addEventListener('pointerdown', event => {
        if (!this.orchard.canWork) return;
        dropped = false;
        this.tool = tool;
        this.pending = null;
        this.render();
        button.setPointerCapture(event.pointerId);
        ghost = this.toolIcon(tool);
        ghost.id = 'deadwood-reblooms-orchard-drag';
        document.body.append(ghost);
        ghost.style.left = `${event.clientX - 15}px`;
        ghost.style.top = `${event.clientY - 15}px`;
      });
      button.addEventListener('pointermove', event => {
        if (!ghost) return;
        ghost.style.left = `${event.clientX - 15}px`;
        ghost.style.top = `${event.clientY - 15}px`;
      });
      button.addEventListener('pointerup', event => {
        ghost?.remove();
        ghost = null;
        const hit = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-orchard-tree]');
        if (hit && this.grid.contains(hit)) {
          dropped = true;
          this.apply(Number(hit.dataset.orchardTree));
        }
      });
      button.addEventListener('pointercancel', () => {
        ghost?.remove();
        ghost = null;
      });
      this.orchard.core.once(':passageinit', () => {
        ghost?.remove();
      });
    }
    this.render();
  }

  private button(text: string, action: () => void): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.addEventListener('click', action);
    return button;
  }

  private link(text: string, action: () => void): HTMLAnchorElement {
    const link = document.createElement('a');
    // 原版内部操作链接不设置 href，避免 SugarCube 将其归为外部链接。
    link.className = 'macro-link link-internal';
    link.textContent = text;
    $(link).ariaClick({ namespace: '.macros', role: 'button' }, action);
    return link;
  }

  private render(): void {
    this.grid.replaceChildren();
    const plots = this.orchard.state[this.site];
    const trees = plots.filter(tree => tree !== null);
    const opened = plots.filter((_, index) => this.orchard.cleared(this.site, index)).length;
    const limit = this.orchard.plotLimit(this.site);
    const ready = trees.filter(tree => this.orchard.ripe(tree)).length;
    const dry = trees.filter(tree => tree.moisture === 0).length;
    this.summary.replaceChildren(document.createTextNode(lanSwitch(`Plots cleared: ${opened} / ${limit}`, `已开垦：${opened} / ${limit}`)));
    const status = document.createElement('span');
    if (dry) {
      status.className = 'purple';
      status.textContent = lanSwitch(` ${dry} ${dry === 1 ? 'tree needs' : 'trees need'} water.`, ` ${dry} 棵果树需要浇水。`);
    }
    this.summary.append(status);
    if (ready) {
      const fruit = document.createElement('span');
      fruit.className = 'green';
      fruit.textContent = lanSwitch(` ${ready} ${ready === 1 ? 'tree is' : 'trees are'} ready for picking.`, ` ${ready} 棵果树已经可以采收。`);
      this.summary.append(fruit);
    }
    const stages = [lanSwitch('Seedling', '幼苗'), lanSwitch('Sapling', '树苗'), lanSwitch('Mature tree', '成树')];
    plots.slice(0, limit).forEach((tree, index) => {
      const cleared = this.orchard.cleared(this.site, index);
      const stage = this.orchard.stage(tree);
      const soil = this.orchard.state.soil[this.site][index];
      const label = `${index + 1} · ${tree ? `${lanSwitch(species[tree.species].name[0], species[tree.species].name[1])} · ${stages[stage]}` : cleared ? lanSwitch('Empty', '空地') : lanSwitch('Overgrown', '未开垦')}`;
      const button = this.button(V.options.images === 1 ? '' : label, () => this.apply(index));
      button.dataset.orchardTree = String(index);
      button.className = 'deadwood-reblooms-orchard-plot';
      button.classList.toggle('watered', !!tree?.moisture);
      button.classList.toggle('fertilised', cleared && (!!tree?.fertiliser || soil.quality > soil.base_quality));
      button.classList.toggle('ready', this.orchard.ripe(tree));
      button.setAttribute('aria-label', tree && !tree.moisture ? `${label} · ${lanSwitch('Dry', '干了')}` : label);
      button.setAttribute('aria-pressed', String(index === this.selected));
      if (tree) {
        const key = (['seedling', 'sapling', 'mature'] as const)[stage];
        if (V.options.images === 1) button.append(image(species[tree.species].images[key], 'deadwood-reblooms-plot-art'));
        if (this.orchard.ripe(tree)) {
          const type = tree.fruit.some(crop => crop.type === 'blood_lemon') ? 'blood_lemon' : tree.fruit[0].type;
          if (V.options.images === 1) {
            const fruit = fruitImage(type);
            fruit.className = 'deadwood-reblooms-orchard-fruit';
            button.append(fruit);
          }
          const count = document.createElement('span');
          count.className = 'deadwood-reblooms-orchard-count';
          count.textContent = String(tree.fruit.reduce((total, crop) => total + crop.amount, 0));
          count.setAttribute('aria-hidden', 'true');
          button.append(count);
          button.setAttribute('aria-label', `${button.getAttribute('aria-label')} · ${lanSwitch('Ready to pick', '可以采收')} · ${count.textContent}`);
        }
      } else if (!cleared && V.options.images === 1) button.append(image(weeds, 'deadwood-reblooms-plot-art'));
      this.grid.append(button);
    });
    for (const button of this.tray.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.tool === this.tool));
      button.disabled = !this.orchard.canWork || (!opened && button.dataset.tool !== 'shovel');
      if (button.dataset.tool === 'plant' && !this.orchard.canPlant(this.orchard.state.seed)) button.disabled = true;
      if (button.dataset.tool === 'fertiliser' && V.fertiliser.current < 1) button.disabled = true;
    }
    this.detail.replaceChildren();
    this.renderSupplies();
    if (!this.orchard.cleared(this.site, this.selected)) {
      const plot = document.createElement('div');
      plot.textContent = lanSwitch(`Plot ${this.selected + 1} · Overgrown`, `第 ${this.selected + 1} 处树位 · 未开垦`);
      this.detail.append(plot);
      if (this.notice) this.receipt(this.notice);
      return;
    }
    const tree = plots[this.selected];
    const soil = this.orchard.state.soil[this.site][this.selected];
    const label = document.createElement('span');
    label.className = 'gold';
    label.textContent = lanSwitch(`Plot ${this.selected + 1} (`, `第 ${this.selected + 1} 块土地（`);
    const quality = document.createElement('span');
    quality.className = ['blue', 'lblue', 'teal', 'green'][soil.quality - 1];
    quality.textContent = lanSwitch(['Poor soil', 'Decent soil', 'Good soil', 'Excellent soil'][soil.quality - 1], ['贫瘠的土壤', '普通的土壤', '肥沃的土壤', '十分肥沃的土壤'][soil.quality - 1]);
    label.append(quality, document.createTextNode(lanSwitch('):', '）：')));
    this.detail.append(label, document.createElement('br'));
    if (tree) {
      const data = species[tree.species];
      const stage = this.orchard.stage(tree);
      const status = document.createElement('span');
      status.className = ['blue', 'lblue', 'teal'][stage];
      status.textContent = `${lanSwitch(data.name[0], data.name[1])} · ${stages[stage]}`;
      this.detail.append(status);
      const water = document.createElement('div');
      water.className = tree.moisture > 0 ? 'green' : 'purple';
      water.textContent =
        tree.moisture > 0
          ? lanSwitch(`The soil has water for ${tree.moisture} more ${tree.moisture === 1 ? 'day' : 'days'}.`, `土壤水分还能维持 ${tree.moisture} 天。`)
          : lanSwitch('The soil is dry. Growth and fruiting have paused.', '土壤干燥，生长与结果已经暂停。');
      this.detail.append(water);
      if (stage < 2) {
        const progress = document.createElement('progress');
        progress.max = data.mature_days;
        progress.value = tree.growth;
        progress.setAttribute('aria-label', lanSwitch('Growth towards maturity', '幼树生长进度'));
        this.detail.append(progress);
      } else {
        const tier = harvest_tiers.filter(tier => tree.harvests >= tier.harvests).length - 1;
        status.append(document.createTextNode(` · ${lanSwitch(['Small tree', 'Medium tree', 'Large tree'][tier], ['小果树', '中等果树', '大果树'][tier])}`));
        if (!data.fruit_seasons.includes(Time.season)) {
          const season = document.createElement('div');
          season.textContent = lanSwitch('The tree still bears fruit, but the harvest is smaller this season.', '这个季节也会结果，只是收成少些。');
          this.detail.append(season);
        }
        const totals: Partial<Record<OrchardFruit, number>> = {};
        for (const crop of tree.fruit) totals[crop.type] = (totals[crop.type] ?? 0) + crop.amount;
        const fruit = document.createElement('div');
        for (const [type, amount] of Object.entries(totals)) {
          const item = document.createElement('span');
          item.className = type === 'blood_lemon' ? 'red' : 'green';
          item.append(fruitImage(type as OrchardFruit), document.createTextNode(`${fruitName(type as OrchardFruit)} × ${amount} `));
          fruit.append(item);
        }
        this.detail.append(fruit);
        if (tree.fruit.length === harvest_batches) {
          const full = document.createElement('div');
          full.className = 'green';
          full.textContent = lanSwitch('The branches are laden with ripe fruit.', '枝头挂满了成熟的水果。');
          this.detail.append(full);
        } else {
          const wait = document.createElement('div');
          const days = fruiting_days - (tree.fruiting ?? 0);
          wait.textContent = lanSwitch(`The next crop needs ${days} more ${days === 1 ? 'day' : 'days'} with enough water.`, `水分充足时，再过 ${days} 天就能结出下一批果实。`);
          this.detail.append(wait);
        }
      }
      if (tree.fertiliser > 0 || soil.quality > soil.base_quality) {
        const fertilised = document.createElement('div');
        fertilised.className = 'green';
        fertilised.textContent =
          tree.fertiliser > 0
            ? lanSwitch(`Fertiliser remains effective for ${tree.fertiliser} ${tree.fertiliser === 1 ? 'day' : 'days'}.`, `肥效还能维持 ${tree.fertiliser} 天。`)
            : lanSwitch('Green Thumb has permanently improved the soil.', '园艺大师已永久改良土壤。');
        this.detail.append(fertilised);
      }
    } else this.detail.append(document.createTextNode(lanSwitch('The soil has been cleared.', '地已经整好了。')));
    // 当页切换工具仍保留回执，离开页面后随本实例释放。
    if (this.notice) this.receipt(this.notice);
    if (this.pending !== null) {
      const warning = document.createElement('span');
      warning.className = 'red';
      warning.textContent = lanSwitch(' Remove this tree? It cannot be recovered.', ' 铲除这棵树？移除后无法恢复。');
      this.detail.append(
        warning,
        document.createElement('br'),
        this.toolIcon('shovel'),
        this.link(lanSwitch('Confirm removal', '确认铲除'), () => this.perform(this.selected)),
        document.createElement('br'),
        image('img/misc/icon/refuse.png'),
        this.link(lanSwitch('Cancel', '取消'), () => {
          this.pending = null;
          this.render();
        })
      );
    }
  }

  private toolIcon(tool: OrchardTool): HTMLElement {
    const paths = {
      plant: species[this.orchard.state.seed].images.seedling,
      water: 'img/misc/icon/watering-can.gif',
      fertiliser: 'img/misc/icon/fertiliser.png',
      harvest: 'img/misc/icon/orchard/harvest.png',
      shovel: 'img/misc/icon/dig.png'
    };
    return image(paths[tool]);
  }

  private renderSupplies(): void {
    this.supplies.replaceChildren();
    const data = species[this.orchard.state.seed];
    const label = document.createElement('label');
    label.append(document.createTextNode(lanSwitch('Seeds: ', '种子：')));
    const select = document.createElement('select');
    for (const key of this.orchard.varieties) {
      const variety = species[key];
      const option = document.createElement('option');
      option.value = key;
      option.textContent = lanSwitch(variety.name[0], variety.name[1]);
      select.append(option);
    }
    if (!this.orchard.varieties.length) {
      const option = document.createElement('option');
      option.textContent = lanSwitch('No seeds discovered', '尚未发现种子');
      select.append(option);
      select.disabled = true;
    }
    if (this.orchard.varieties.length) select.value = this.orchard.state.seed;
    select.addEventListener('change', () => {
      this.orchard.state.seed = select.value as OrchardSpecies;
      const button = this.tray.querySelector('[data-tool="plant"]')!;
      button.firstElementChild?.replaceWith(this.toolIcon('plant'));
      this.render();
    });
    label.append(select);
    const stock = document.createElement('div');
    stock.textContent = lanSwitch(`You have ${V.fertiliser.current} ${V.fertiliser.current === 1 ? 'bag' : 'bags'} of fertiliser.`, `你有 ${V.fertiliser.current} 袋肥料。`);
    const season = document.createElement('div');
    const offSeasonPercent = Math.round(off_season_yield_multiplier * 100);
    season.textContent = `${lanSwitch('Peak season: ', '丰产季节：')}${data.fruit_seasons.map(key => lanSwitch(...seasons[key])).join(' / ')}${lanSwitch(`. Other seasons yield ${offSeasonPercent}% of the normal harvest.`, `。其他季节产量为正常收成的 ${offSeasonPercent}%。`)}`;
    this.supplies.append(label, stock);
    if (this.orchard.varieties.length) {
      const planting = document.createElement('div');
      const plantingSeasons = data.plant_seasons.map(key => lanSwitch(...seasons[key])).join(' / ');
      planting.textContent = lanSwitch(`Planting season: ${plantingSeasons}`, `播种季节：${plantingSeasons}`);
      if (!this.orchard.canPlant(this.orchard.state.seed)) planting.className = 'lblue';
      this.supplies.append(planting, season);
    } else if (this.orchard.cleared(this.site, this.selected)) {
      const hint = document.createElement('i');
      hint.className = 'lblue';
      hint.textContent = lanSwitch('Save seeds from fruit you pick or buy.', '摘到或买到水果时，可以留下种子。');
      this.supplies.append(hint);
    }
    const next = this.orchard.nextPlot(this.site);
    if (next !== -1 && this.orchard.canWork) {
      const minutes = Math.min(clearing_step_minutes, this.orchard.state.clearing[this.site][next]);
      const clearing = document.createElement('div');
      clearing.className = 'deadwood-reblooms-orchard-clearing';
      clearing.append(
        this.toolIcon('shovel'),
        this.link(lanSwitch(`Clear plot ${next + 1} (0:${String(minutes).padStart(2, '0')})`, `开垦第 ${next + 1} 处树位 (0:${String(minutes).padStart(2, '0')})`), () => this.perform(next, 'shovel')),
        this.orchard.core.SugarCube.Wikifier.wikifyEval('<<ggtiredness>>')
      );
      const remaining = this.orchard.state.clearing[this.site][next];
      if (remaining < orchard_sites[this.site].clearing_minutes) {
        const progress = document.createElement('progress');
        progress.max = orchard_sites[this.site].clearing_minutes;
        progress.value = progress.max - remaining;
        progress.setAttribute('aria-label', lanSwitch('Land clearing progress', '开垦进度'));
        clearing.append(progress);
      }
      this.supplies.append(clearing);
      if (this.site === 'farm' && this.orchard.canAskAlex) {
        const help = document.createElement('div');
        help.append(
          this.toolIcon('shovel'),
          this.link(lanSwitch(`Ask Alex to help clear (0:${String(minutes / 2).padStart(2, '0')})`, `请艾利克斯一起开垦 (0:${String(minutes / 2).padStart(2, '0')})`), () =>
            this.perform(next, 'shovel', true)
          ),
          this.orchard.core.SugarCube.Wikifier.wikifyEval('<<gtiredness>>')
        );
        this.supplies.append(help);
      }
    }
    const tree = this.orchard.state[this.site][this.selected];
    if (this.site === 'farm' && this.orchard.canAskAlex && tree) {
      const help = document.createElement('div');
      if (this.orchard.ripe(tree)) {
        help.append(
          this.toolIcon('harvest'),
          this.link(lanSwitch('Ask Alex to help pick (0:05)', '请艾利克斯一起采果 (0:05)'), () => this.perform(this.selected, 'harvest', true))
        );
      } else if (tree.moisture === 0) {
        help.append(
          this.toolIcon('water'),
          this.link(lanSwitch('Ask Alex to help water (0:02:30)', '请艾利克斯一起浇水 (0:02:30)'), () => this.perform(this.selected, 'water', true))
        );
      }
      if (help.firstElementChild) this.supplies.append(help);
    }
  }

  private apply(index: number): void {
    this.selected = index;
    this.pending = null;
    const plantingBlocked = this.tool === 'plant' && !this.orchard.canPlant(this.orchard.state.seed);
    if (plantingBlocked || (!this.orchard.cleared(this.site, index) && (this.tool !== 'shovel' || index !== this.orchard.nextPlot(this.site)))) {
      this.render();
    } else if (this.tool === 'shovel' && this.orchard.state[this.site][index]) {
      this.pending = index;
      this.render();
    } else this.perform(index);
  }

  private perform(index: number, tool = this.tool, helped = false): void {
    const passage = this.orchard.core.passage.title;
    const minutes = this.orchard.act(this.site, index, tool, helped);
    this.pending = null;
    if (!minutes) {
      this.render();
      const text = document.createElement('span');
      text.className = 'purple';
      text.textContent = lanSwitch(' You cannot do that here now.', ' 现在无法这样操作。');
      this.detail.append(text);
      return;
    }
    // 操作时间走原版 pass，避免自建时钟漏掉日程、天气和跨日事件。
    const clearing = this.orchard.notice?.clearing !== undefined;
    const pass = Number.isInteger(minutes) ? `<<pass ${minutes}>>` : `<<pass ${Math.round(minutes * 60)} 'sec'>>`;
    this.orchard.core.SugarCube.Wikifier.wikifyEval(
      `${this.site === 'farm' ? `<<farm_count ${minutes}>>` : ''}${clearing ? `<<physique ${minutes / 10}>><<tiredness ${minutes / 10}>>` : '<<tiredness 1>><<tending 1>>'}${pass}`
    );
    if (this.orchard.core.passage.title !== passage) {
      this.orchard.notice = undefined;
      return;
    }
    if (this.orchard.notice?.clearing === 0) this.selected = index;
    const interrupted = this.site === 'farm' && this.orchard.farmInterrupted;
    if (interrupted) {
      this.orchard.core.SugarCube.Engine.play('Farm Work');
      return;
    }
    this.orchard.notice ??= { tool };
    this.orchard.core.SugarCube.Engine.play(orchard_sites[this.site].home_passage ?? (this.site === 'shrine' ? 'Deadwood Reblooms Raven Shrine Garden' : 'Deadwood Reblooms Orchard'));
  }

  private receipt(receipt: OrchardReceipt): void {
    const { tool } = receipt;
    const result = document.createElement('div');
    const messages = {
      plant: ['You sow the seeds and cover them with soil.', '你播下种子，轻轻覆上一层土。'],
      water: ['Water slowly soaks into the soil around the roots.', '水慢慢渗入树根周围的土壤。'],
      fertiliser: ['You work the fertiliser into the soil.', '你把肥料拌入土里。'],
      harvest: receipt.donated
        ? ['You leave a share of the fruit for the kitchen and put yours away.', '你给厨房留下一份水果，把自己的收成收好。']
        : ['You pick the ripe fruit and put it away.', '你采下成熟的水果，把它们收好。'],
      shovel:
        receipt.clearing === undefined
          ? ['You remove the tree and fill the hole.', '你移除果树，把坑填平。']
          : receipt.clearing === 0
            ? ['You pull out the last roots and level the ground.', '你拔出最后几根草根，把土地整平。']
            : ['You loosen the earth and pull out another tangle of roots.', '你松开泥土，又清出一片纠缠的草根。']
    };
    result.append(document.createTextNode(lanSwitch(...messages[tool])));
    if (receipt.helped) result.append(document.createTextNode(lanSwitch(' Alex works alongside you, then returns to the paperwork.', ' 艾利克斯帮你干完这阵活，随后回去处理账务。')));
    if (receipt.clearing === 0) {
      const ready = document.createElement('span');
      ready.className = 'green';
      ready.textContent = lanSwitch(' The plot is clear.', ' 这处树位已经开好了。');
      result.append(ready);
    }
    result.append(this.orchard.core.SugarCube.Wikifier.wikifyEval(receipt.clearing === undefined ? '<<gtiredness>><<gtending>>' : '<<ggtiredness>>'));
    if (receipt.donated) result.append(this.orchard.core.SugarCube.Wikifier.wikifyEval('<<ggrace monk>>'));
    if (receipt.kept) {
      const kept = document.createElement('div');
      for (const [type, amount] of Object.entries(receipt.kept)) {
        const item = document.createElement('span');
        item.className = type === 'blood_lemon' ? 'red' : 'green';
        item.textContent = `${fruitName(type as OrchardFruit)} × ${amount} `;
        kept.append(item);
      }
      result.append(kept);
    }
    this.detail.append(result);
  }
}
