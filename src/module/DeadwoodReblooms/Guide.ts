import introCN from '@/assets/Hint/CN/DeadwoodReblooms.md';
import introEN from '@/assets/Hint/EN/DeadwoodReblooms.md';

export default class Guide {
  public constructor(private readonly core: typeof maplebirch) {}

  private get content(): HTMLElement {
    return document.getElementById('deadwood-reblooms-content')!;
  }

  public render(): string {
    return this.core.marked.parse(lanSwitch(introEN, introCN), { async: false });
  }

  public search(input: string): void {
    this.clear();
    const keyword = input.trim();
    if (!keyword) return;
    const regex = new RegExp(keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const walker = document.createTreeWalker(this.content, NodeFilter.SHOW_TEXT);
    const nodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (!node.parentElement?.closest('script, style, nav, button')) nodes.push(node);
    }
    for (const node of nodes) {
      const source = node.data;
      const matches = [...source.matchAll(regex)];
      if (matches.length === 0) continue;
      const fragment = document.createDocumentFragment();
      let offset = 0;
      for (const match of matches) {
        const start = match.index;
        fragment.append(document.createTextNode(source.slice(offset, start)));
        const highlight = document.createElement('span');
        highlight.className = 'gold deadwood-reblooms-search-result';
        highlight.textContent = match[0];
        fragment.append(highlight);
        offset = start + match[0].length;
      }
      fragment.append(document.createTextNode(source.slice(offset)));
      node.replaceWith(fragment);
    }
    const result = this.content.querySelector('.deadwood-reblooms-search-result');
    if (result) {
      result.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const noResult = document.createElement('div');
    noResult.className = 'gold deadwood-reblooms-no-search-result';
    noResult.textContent = this.core.t('deadwood-reblooms:search.noResults');
    this.content.before(noResult);
  }

  public clear(): void {
    this.content.parentElement?.querySelector('.deadwood-reblooms-no-search-result')?.remove();
    const results = this.content.querySelectorAll('.deadwood-reblooms-search-result');
    if (!results.length) return;
    results.forEach(element => element.replaceWith(...element.childNodes));
    this.content.normalize();
  }
}
