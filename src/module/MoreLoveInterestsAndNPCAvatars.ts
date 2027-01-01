import type { Module } from '@scml-dol-maplebirch/types';
import convertPartners from '@/migrations/Partners';
import yaml from '@/assets/State/MoreLoveInterestsAndNPCAvatars.yaml';
import NPCAvatars from './MoreLoveInterestsAndNPCAvatars/Avatars';
import Social from './MoreLoveInterestsAndNPCAvatars/Social';

class MoreLoveInterests {
  private partners: string[] = [];

  public constructor(
    readonly core: typeof maplebirch,
    readonly avatars: NPCAvatars
  ) {}

  public preInit(): void {
    this.core.tool.defineS('deadwood-reblooms-love-interest-message', () => this.message);
    this.core.dynamic.State.add('gate', 'MoreLoveInterest', {
      output: 'deadwood-reblooms-love-interest-message',
      action: () => {
        if (this.limit >= 4) {
          V.MoreLoveInterestsAndNPCAvatars.accepted = true;
          return;
        }
        this.selected = this.selected.slice(0, this.limit);
      },
      cond: () => !!V.loveInterest && !V.alternateCharacter && (this.limit < 4 || !V.MoreLoveInterestsAndNPCAvatars.accepted) && this.selected.length > this.limit
    });
    const defaults = this.core.yaml.load(yaml) as typeof V.MoreLoveInterestsAndNPCAvatars;
    this.core.on(':variable', source => {
      this.core.utils.fill(V, { MoreLoveInterestsAndNPCAvatars: defaults });
      if (source === 'backComp') convertPartners();
    });
  }

  private get selected(): string[] {
    const { primary, secondary, tertiary } = V.loveInterest;
    return [primary, secondary, tertiary, ...V.MoreLoveInterestsAndNPCAvatars.extra].filter(name => name !== 'None');
  }

  private set selected(names: string[]) {
    const [primary = 'None', secondary = 'None', tertiary = 'None', ...extra] = names;
    Object.assign(V.loveInterest, { primary, secondary, tertiary });
    V.MoreLoveInterestsAndNPCAvatars.extra = extra;
  }

  private get limit(): number {
    return Math.max(1, V.awarelevel ?? 0);
  }

  private get message(): string {
    let text = '';
    let color = '';
    if (this.limit > 3) {
      text = this.core.t('deadwood-reblooms:loveInterests:attitude:quaternary');
      color = 'lustful';
    } else if (this.limit > 2) {
      text = this.core.t('deadwood-reblooms:loveInterests:attitude:tertiary');
      color = 'lewd';
    } else if (this.limit > 1) {
      text = this.core.t('deadwood-reblooms:loveInterests:attitude:secondary');
      color = 'pink';
    } else {
      text = this.core.t('deadwood-reblooms:loveInterests:attitude:primary');
      color = 'blue';
    }
    return `<i class='${color}'>${text}</i><br>`;
  }

  public remove(name: string): void {
    this.selected = this.selected.filter(partner => partner !== name);
  }

  public menu(): HTMLElement {
    this.partners = this.selected;
    return this.panel;
  }

  private get panel(): HTMLElement {
    const panel = document.createElement('section');
    panel.className = 'd-grid deadwood-reblooms-love-interests';

    const title = document.createElement('div');
    title.className = 'gold bold deadwood-reblooms-love-interests-title';
    title.textContent = this.core.t('deadwood-reblooms:loveInterests:title');
    panel.append(title);

    const selected = this.selected;
    const candidates = setup.loveInterestNpc.filter((name: string) => window.isPossibleLoveInterest(name) && !selected.includes(name));
    panel.append(this.group('deadwood-reblooms:loveInterests:selected', selected, true));
    panel.append(this.group('deadwood-reblooms:loveInterests:available', candidates, false));

    V.LIChanged = V.transformationParts.traits.mateForLife !== 'disabled' && this.partners.some(name => !window.isLoveInterest(name));
    if (V.LIChanged) {
      const warning = document.createElement('div');
      warning.className = 'red';
      warning.textContent = this.core.t('deadwood-reblooms:loveInterests:mateForLife');
      panel.append(warning);
    }
    return panel;
  }

  private group(labelKey: string, names: string[], selected: boolean): HTMLElement {
    const group = document.createElement('div');
    group.className = 'deadwood-reblooms-love-interests-group';

    const label = document.createElement('div');
    label.className = selected ? 'lewd' : 'green';
    label.textContent = `${this.core.t(labelKey)} (${names.length})`;
    group.append(label);

    if (!selected && names.length === 0 && this.selected.length > 0) {
      const complete = document.createElement('div');
      complete.className = `gold deadwood-reblooms-love-interests-complete${V.options.textAnimsAll ? ' deadwood-reblooms-love-interests-complete-animated' : ''}`;
      complete.textContent = this.core.t('deadwood-reblooms:loveInterests:allSelected');
      group.append(complete);
      return group;
    }

    const list = document.createElement('div');
    list.className = 'd-grid deadwood-reblooms-love-interests-list';
    list.dataset.selected = String(selected);

    const swap = (from: number, to: number) => {
      [names[from], names[to]] = [names[to], names[from]];
      this.selected = names;
      group.closest('.deadwood-reblooms-love-interests')?.replaceWith(this.panel);
    };

    names.forEach((name, index) => {
      const item = document.createElement('div');
      item.className = `d-grid deadwood-reblooms-love-interest ${selected ? 'lewd' : 'green'}`;
      item.dataset.name = name;

      const main = document.createElement('button');
      main.type = 'button';
      main.className = 'd-grid w-100 deadwood-reblooms-love-interest-main';
      const icon = this.avatars.avatar(name);
      if (icon) main.append(icon);
      const text = document.createElement('span');
      text.textContent = this.core.auto(name);
      main.append(text);
      main.addEventListener('click', () => {
        if (selected) this.remove(name);
        else this.selected = [...this.selected, name];
        group.closest('.deadwood-reblooms-love-interests')?.replaceWith(this.panel);
      });
      item.append(main);

      list.append(item);
      if (!selected) return;

      item.draggable = true;
      const controls = document.createElement('div');
      controls.className = 'd-grid w-100 deadwood-reblooms-love-interest-controls';
      for (const [offset, symbol] of [
        [-1, '←'],
        [1, '→']
      ] as const) {
        const move = document.createElement('button');
        move.type = 'button';
        move.className = 'p-0';
        move.textContent = symbol;
        move.disabled = index + offset < 0 || index + offset >= names.length;
        move.addEventListener('click', () => swap(index, index + offset));
        controls.append(move);
      }
      item.append(controls);

      item.addEventListener('dragstart', e => {
        e.dataTransfer?.setData('text/plain', name);
        item.classList.add('deadwood-reblooms-dragging');
      });
      item.addEventListener('dragend', () => item.classList.remove('deadwood-reblooms-dragging'));
      item.addEventListener('dragover', e => e.preventDefault());
      item.addEventListener('drop', e => {
        e.preventDefault();
        const from = names.indexOf(e.dataTransfer?.getData('text/plain') ?? '');
        if (from >= 0 && from !== index) swap(from, index);
      });
    });

    group.append(list);
    return group;
  }
}

class MoreLoveInterestsAndNPCAvatars implements Module {
  public readonly avatars = new NPCAvatars();
  public readonly loveInterests: MoreLoveInterests;

  public constructor(readonly core: typeof maplebirch) {
    this.loveInterests = new MoreLoveInterests(core, this.avatars);
  }

  public preInit(): void {
    this.loveInterests.preInit();
    Social.preInit(this);
  }

  public icon(name: string, premade: boolean): string {
    if (premade) return `poster-${name.replaceAll('_', '-')}`;
    const normalized = String(name ?? '')
      .trim()
      .toLowerCase();
    if (normalized.includes('vrel') && normalized.includes('puri')) return 'poster-purivrel';
    const aliases: Record<string, readonly string[]> = {
      vrel: ['vrel', 'vrelnir'],
      puri: ['puri', 'purityguy'],
      nona: ['nona', '诺娜'],
      fayne: ['fayne', '费恩'],
      seabird: ['seabird', '海鸟']
    };
    for (const [icon, names] of Object.entries(aliases)) if (names.includes(normalized)) return `poster-${icon}`;
    if (['象牙怨灵', 'ivory wraith'].some(alias => normalized.includes(alias))) {
      const life = this.core.tool.rand.create({ seed: Time.date.midnight.timeStamp }).unit() >= 0.96;
      return `poster-iw${life ? 'life' : (V.ivoryWraith.state ?? 'life')}`;
    }
    return ['dol', 'degrees of lewdity'].some(alias => normalized.includes(alias)) ? 'poster-dol' : 'poster';
  }

  public Init(): void {
    const original = window.isLoveInterest;
    window.isLoveInterest = name => original(name) || (!V.alternateCharacter && V.MoreLoveInterestsAndNPCAvatars?.extra.includes(name));
  }
}

export default MoreLoveInterestsAndNPCAvatars;
