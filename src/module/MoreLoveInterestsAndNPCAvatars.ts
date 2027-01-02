import type { Module } from '@scml-dol-maplebirch/types';
import bindState from './DeadwoodReblooms/State';
import yaml from '@/assets/State/MoreLoveInterestsAndNPCAvatars.yaml';
import NPCAvatars from './MoreLoveInterestsAndNPCAvatars/Avatars';
import Social from './MoreLoveInterestsAndNPCAvatars/Social';

class MoreLoveInterests {
  private partners: string[] = [];

  public constructor(readonly core: typeof maplebirch) {}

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
    bindState(this.core, 'MoreLoveInterestsAndNPCAvatars', defaults);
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

  public get groups(): string[][] {
    const selected = this.selected;
    const candidates = setup.loveInterestNpc.filter((name: string) => window.isPossibleLoveInterest(name) && !selected.includes(name));
    return [selected, candidates];
  }

  private get panel(): HTMLElement {
    V.LIChanged = V.transformationParts.traits.mateForLife !== 'disabled' && this.partners.some(name => !window.isLoveInterest(name));
    const panel = this.core.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-love-interests>>').getElementById('deadwood-reblooms-partners')!;
    const names = this.selected;
    const swap = (from: number, to: number) => {
      [names[from], names[to]] = [names[to], names[from]];
      this.selected = names;
      panel.replaceWith(this.panel);
    };
    for (const item of panel.querySelectorAll<HTMLElement>('.deadwood-reblooms-love-interest')) {
      const name = item.dataset.name!;
      const index = names.indexOf(name);
      item.querySelector<HTMLButtonElement>('.deadwood-reblooms-love-interest-main')!.onclick = () => {
        if (index < 0) this.selected = [...this.selected, name];
        else this.remove(name);
        panel.replaceWith(this.panel);
      };
      if (index < 0) continue;

      for (const button of item.querySelectorAll<HTMLButtonElement>('[data-move]')) {
        const to = index + Number(button.dataset.move);
        button.disabled = to < 0 || to >= names.length;
        button.onclick = () => swap(index, to);
      }
      item.draggable = true;
      item.ondragstart = e => {
        e.dataTransfer?.setData('text/plain', name);
        item.classList.add('deadwood-reblooms-dragging');
      };
      item.ondragend = () => item.classList.remove('deadwood-reblooms-dragging');
      item.ondragover = e => e.preventDefault();
      item.ondrop = e => {
        e.preventDefault();
        const from = names.indexOf(e.dataTransfer?.getData('text/plain') ?? '');
        if (from >= 0 && from !== index) swap(from, index);
      };
    }
    return panel;
  }
}

class MoreLoveInterestsAndNPCAvatars implements Module {
  public readonly avatars = new NPCAvatars();
  public readonly loveInterests: MoreLoveInterests;

  public constructor(readonly core: typeof maplebirch) {
    this.loveInterests = new MoreLoveInterests(core);
  }

  public preInit(): void {
    this.core.tool.defineS('deadwood-reblooms-avatar', (name: string) => this.avatars.avatar(name));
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
