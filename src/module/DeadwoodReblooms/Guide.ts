/// <reference types="@rspack/core/module" />

const hints = import.meta.glob<string>('../../assets/Hint/*/*.md', { eager: true, import: 'default' });

const groups = [
  ['School and relationships', '校园与相处', ['Romance', 'MoreLoveInterestsAndNPCAvatars', 'LifeSimulation']],
  ['Work and property', '生计与家业', ['Finance', 'StreetLife', 'Countryside']],
  ['Travel and exploration', '出行与探索', ['Equipment', 'Transport', 'BirdTower', 'Temple']],
  ['Transformations and the sky', '转化与天象', ['MoreTransformations', 'NPCTransformations', 'CelestialAnomalies']],
  ['Health and combat', '身体与战斗', ['Resolve', 'Breakthroughs', 'LongerCombat']],
  ['Portraits and cheats', '立绘与作弊', ['NPCSidebarPortrait', 'UnLockCheatAndCombatStatusDisplay', 'IncantationCheatCollection']]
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

  public render(): HTMLElement {
    const root = document.createElement('div');
    root.className = 'deadwood-reblooms-guide no-numberify';
    const folder = '../../assets/Hint/' + lanSwitch('EN', 'CN') + '/';
    const gui = this.core.services.gui;
    const modules = [...gui.enabledModules, ...gui.disabledModules];
    const switches = new Map<string, HTMLInputElement>();
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    root.innerHTML = this.core.marked.parse(hints[folder + 'Index.md'], { async: false });
    const nav = document.createElement('nav');
    nav.className = 'deadwood-reblooms-guide-contents';
    nav.setAttribute('aria-label', lanSwitch('Guide contents', '指南目录'));
    root.append(status, nav);

    const refresh = () => {
      const enabled = new Set(gui.enabledModules.map(module => module.name));
      const pending: string[] = [];
      for (const [name, input] of switches) {
        const label = lanSwitch(...this.titles.get(name)!);
        input.checked = enabled.has(name);
        input.disabled = false;
        input.title = (input.checked ? lanSwitch('Disable ', '停用') : lanSwitch('Enable ', '启用')) + label;
        if (input.checked !== !!this.core.get(name)) pending.push(label);
      }
      status.hidden = !pending.length;
      status.textContent = pending.length ? lanSwitch('Reload required for ', '待重载：') + pending.join(lanSwitch(', ', '、')) : '';
    };
    for (const [en, cn, names] of groups) {
      const group = document.createElement('section');
      group.className = 'deadwood-reblooms-guide-group';
      const heading = document.createElement('h2');
      heading.className = 'deadwood-reblooms-guide-group-title gold';
      heading.textContent = lanSwitch(en, cn);
      const list = document.createElement('ul');
      list.className = 'd-grid grid-auto-3';
      group.append(heading, list);
      for (const name of names) {
        const source = hints[folder + name + '.md'];
        const module = modules.find(item => item.name === name);
        if (!source || !module || module.protected || (module.type === 'exposed' && !module.lifecycle)) continue;
        const label = lanSwitch(...this.titles.get(name)!);
        const item = document.createElement('li');
        item.className = 'd-flex';
        const chapter = document.createElement('section');
        chapter.id = 'deadwood-reblooms-guide-' + name;
        chapter.className = 'deadwood-reblooms-guide-chapter';
        chapter.tabIndex = -1;
        chapter.innerHTML = this.core.marked.parse(source, { async: false });
        // 框架为 Markdown 标题生成的短 ID 可能与原版界面重复。
        for (const subheading of chapter.querySelectorAll('h2')) subheading.removeAttribute('id');
        const title = document.createElement('h2');
        title.className = 'deadwood-reblooms-guide-chapter-title gold';
        title.textContent = label;
        chapter.prepend(title);
        root.append(chapter);
        const link = document.createElement('a');
        link.textContent = label;
        link.href = '#' + chapter.id;
        link.onclick = event => {
          event.preventDefault();
          chapter.focus({ preventScroll: true });
          chapter.scrollIntoView({ block: 'start' });
        };
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = 'deadwood-reblooms-module-' + name;
        input.dataset.guideModule = name;
        input.setAttribute('aria-label', label);
        switches.set(name, input);
        input.onchange = async () => {
          for (const checkbox of switches.values()) checkbox.disabled = true;
          try {
            await gui.setModuleStates({ [name]: input.checked });
            refresh();
          } catch {
            refresh();
            status.hidden = false;
            status.textContent = lanSwitch('Could not save the setting for ', '未能保存以下模块的设置：') + label;
          }
        };
        item.append(link, input);
        list.append(item);
      }
      if (list.childElementCount) nav.append(group);
    }
    refresh();
    return root;
  }

  public search(input: string): void {
    this.clearResults();
    const keyword = input.trim();
    if (!keyword) return;
    const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    for (const block of this.content.querySelectorAll('.deadwood-reblooms-guide-chapter :is(h2, p, li, th, td):not(li *)')) {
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
    if (result) {
      result.scrollIntoView({ block: 'center' });
      return;
    }
    const noResult = document.createElement('div');
    noResult.className = 'gold deadwood-reblooms-no-search-result';
    noResult.textContent = this.core.t('deadwood-reblooms:search.noResults');
    this.content.before(noResult);
  }

  public clear(): void {
    const input = document.querySelector<HTMLInputElement>('#deadwood-reblooms-search input')!;
    input.value = '';
    input.dispatchEvent(new Event('change'));
    this.clearResults();
  }

  private clearResults(): void {
    this.content.parentElement?.querySelector('.deadwood-reblooms-no-search-result')?.remove();
    const results = this.content.querySelectorAll('.deadwood-reblooms-search-result');
    if (!results.length) return;
    results.forEach(element => element.replaceWith(...element.childNodes));
    this.content.normalize();
  }
}
