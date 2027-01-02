/// <reference types="@rspack/core/module" />

const hints = import.meta.glob<string>('../../assets/Hint/*/*.md', { eager: true, import: 'default' });

const chapters = [
  ['Relationships and social life', '恋人与社交', ['Romance', 'MoreLoveInterestsAndNPCAvatars', 'NPCSidebarPortrait']],
  ['Daily life and business', '日常与经营', ['LifeSimulation', 'Countryside', 'Finance']],
  ['Streets and travel', '街头与出行', ['StreetLife', 'Transport', 'Equipment']],
  ['Places and skies', '地点与天象', ['Temple', 'BirdTower', 'CelestialAnomalies']],
  ['Transformations and growth', '转化与成长', ['MoreTransformations', 'NPCTransformations', 'Breakthroughs']],
  ['Survival and combat', '生存与战斗', ['Resolve', 'LongerCombat']],
  ['Cheats', '作弊工具', ['UnLockCheatAndCombatStatusDisplay', 'IncantationCheatCollection']]
] as const;

export default class Guide {
  public readonly titles = new Map<string, [string, string]>([
    ['MoreLoveInterestsAndNPCAvatars', ['More love interests and social portraits', '更多恋人与社交栏头像']],
    ['UnLockCheatAndCombatStatusDisplay', ['Cheat access and combat stats', '解锁作弊与战斗数值显示']],
    ['LongerCombat', ['Longer Combat', '更长遭遇战']],
    ['IncantationCheatCollection', ['Cheat Collection', '作弊集']]
  ]);

  public constructor(private readonly core: typeof maplebirch) {}

  private get content(): HTMLElement {
    return document.getElementById('deadwood-reblooms-content')!;
  }

  private get folder(): string {
    return '../../assets/Hint/' + lanSwitch('EN', 'CN') + '/';
  }

  public get groups() {
    const { enabledModules, disabledModules } = this.core.services.gui;
    const modules = new Map([...enabledModules, ...disabledModules].map(module => [module.name, module]));
    return chapters
      .map(([en, cn, names]) => ({
        title: lanSwitch(en, cn),
        entries: names.flatMap(name => {
          const module = modules.get(name);
          if (!module || module.protected || (module.type === 'exposed' && !module.lifecycle) || !hints[this.folder + name + '.md']) return [];
          return [{ name, id: 'deadwood-reblooms-guide-' + name, label: lanSwitch(...this.titles.get(name)!) }];
        })
      }))
      .filter(group => group.entries.length);
  }

  public mount(): void {
    const root = this.content;
    const nav = root?.querySelector<HTMLElement>('#deadwood-reblooms-guide-nav');
    if (!nav) return;
    const folder = this.folder;
    for (const section of root.querySelectorAll<HTMLElement>('[data-guide-text]')) {
      section.innerHTML = this.core.marked.parse(hints[folder + section.dataset.guideText + '.md'], { async: false });
      for (const heading of section.querySelectorAll('h2[id]')) heading.removeAttribute('id');
    }

    const gui = this.core.services.gui;
    const status = root.querySelector<HTMLElement>('#deadwood-reblooms-guide-status')!;
    const switches = nav.querySelectorAll<HTMLInputElement>('[data-guide-module]');
    const syncSwitches = (error?: string) => {
      const enabled = new Set(gui.enabledModules.map(module => module.name));
      const pending: string[] = [];
      for (const input of switches) {
        const name = input.dataset.guideModule!;
        const label = input.getAttribute('aria-label')!;
        input.checked = enabled.has(name);
        input.disabled = false;
        input.title = (input.checked ? lanSwitch('Disable ', '停用') : lanSwitch('Enable ', '启用')) + label;
        if (input.checked !== !!this.core.get(name)) pending.push(label);
      }
      status.hidden = !pending.length && !error;
      status.textContent = error || lanSwitch('Reload required for ', '待重载：') + pending.join(lanSwitch(', ', '、'));
    };
    nav.onchange = async event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !input.dataset.guideModule) return;
      for (const checkbox of switches) checkbox.disabled = true;
      try {
        await gui.setModuleStates({ [input.dataset.guideModule]: input.checked });
        syncSwitches();
      } catch {
        syncSwitches(lanSwitch('Could not save the setting for ', '未能保存以下模块的设置：') + input.getAttribute('aria-label'));
      }
    };
    nav.onclick = event => {
      const link = event.target;
      if (!(link instanceof HTMLAnchorElement)) return;
      event.preventDefault();
      const chapter = root.querySelector<HTMLElement>(link.hash)!;
      chapter.focus({ preventScroll: true });
      chapter.scrollIntoView({ block: 'start' });
    };
    syncSwitches();
  }

  public search(input: string): void {
    this.clearResults();
    const keyword = input.trim();
    if (!keyword) return;
    const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    for (const block of this.content.querySelectorAll('article :is(h2, p, li, th, td):not(li *)')) {
      const matches = [...block.textContent.matchAll(regex)];
      if (!matches.length) continue;
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      let offset = 0;
      let index = 0;
      for (const node of nodes) {
        const end = offset + node.length;
        while (index < matches.length && matches[index].index < end) {
          const match = matches[index];
          const start = Math.max(offset, match.index);
          const stop = match.index + match[0].length;
          const highlight = document.createElement('span');
          highlight.className = 'gold deadwood-reblooms-search-result';
          highlight.textContent = node.data.slice(start - offset, stop - offset);
          node.before(node.data.slice(0, start - offset), highlight);
          node.deleteData(0, stop - offset);
          offset = Math.min(stop, end);
          if (stop > end) break;
          index++;
        }
        offset = end;
        if (index === matches.length) break;
      }
    }
    const result = this.content.querySelector('.deadwood-reblooms-search-result');
    if (result) result.scrollIntoView({ block: 'center' });
    else this.content.querySelector<HTMLElement>('#deadwood-reblooms-guide-empty')!.hidden = false;
  }

  public clear(): void {
    const input = document.querySelector<HTMLInputElement>('#deadwood-reblooms-search input')!;
    input.value = '';
    input.dispatchEvent(new Event('change'));
    this.clearResults();
  }

  private clearResults(): void {
    this.content.querySelector<HTMLElement>('#deadwood-reblooms-guide-empty')!.hidden = true;
    const results = this.content.querySelectorAll('.deadwood-reblooms-search-result');
    if (!results.length) return;
    results.forEach(element => element.replaceWith(...element.childNodes));
    this.content.normalize();
  }
}
