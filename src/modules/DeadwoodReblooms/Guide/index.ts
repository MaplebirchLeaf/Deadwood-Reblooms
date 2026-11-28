import introCN from '@/assets/hint/CN/Index.md';
import introEN from '@/assets/hint/EN/Index.md';
import chapters from './Chapters';
import View from './View';

interface GuideSection {
  id: string;
  title: string;
  content: string;
  module?: string;
  category?: string;
  subchapter?: boolean;
}

export default class Guide {
  private readonly groups = new Map<string, () => readonly GuideSection[]>();

  public constructor(private readonly core: typeof maplebirch) {}

  public add(id: string, sections: () => readonly GuideSection[]): void {
    this.groups.set(id, sections);
  }

  public bind(textbox: HTMLInputElement, content: HTMLElement): View {
    return new View(textbox, content, this.core);
  }

  public render(id = 'deadwood-reblooms-guide', intro = lanSwitch(introEN, introCN), sections: readonly GuideSection[] = chapters()): string {
    const scoped = (prefix: string, sections: readonly GuideSection[]): GuideSection[] => sections.map(section => ({ ...section, id: `${prefix}-${section.id}` }));
    const entries = scoped(id, sections);
    const extra = [...this.groups].flatMap(([prefix, sections]) => scoped(prefix, sections()).map(section => ({ ...section, category: section.category ?? lanSwitch('Companion mods', '联动模组') })));
    const credits = sections.findIndex(section => section.id === 'Credits');
    entries.splice(credits < 0 ? entries.length : credits, 0, ...extra);
    const escape = (text: string): string => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
    const markdown = (text: string): string => {
      const rendered = this.core.marked.parse(text);
      return typeof rendered === 'string' ? rendered : '';
    };
    const target = (section: GuideSection): string => escape(section.id);
    const groups = new Map<string, GuideSection[]>();
    for (const section of entries) {
      if (section.subchapter) continue;
      const category = section.category ?? '';
      const group = groups.get(category) ?? [];
      group.push(section);
      groups.set(category, group);
    }
    const contents = [...groups]
      .map(([category, group]) => {
        const heading = category ? `<h2 class='deadwood-reblooms-guide-group-title'>${escape(category)}</h2>` : '';
        const items = group.map(section => {
          const checkbox = section.module
            ? `<input type='checkbox' data-guide-module='${escape(section.module)}' aria-label='${escape(lanSwitch('Enable ' + section.title, '启用' + section.title))}' disabled>`
            : '';
          return `<li><a href='#${target(section)}'>${escape(section.title)}</a>${checkbox}</li>`;
        });
        return `<section class='deadwood-reblooms-guide-group'>${heading}<ul>${items.join('')}</ul></section>`;
      })
      .join('');
    const body = entries
      .map(
        section =>
          `<section id='${target(section)}' class='deadwood-reblooms-guide-chapter' tabindex='-1'><h2 class='deadwood-reblooms-guide-chapter-title'>${escape(section.title)}</h2>${markdown(section.content)}</section>`
      )
      .join('');
    return `<div class='deadwood-reblooms-guide-intro'>${markdown(intro)}</div><nav class='deadwood-reblooms-guide-contents' aria-label='${lanSwitch('Guide contents', '指南目录')}'><p data-guide-status role='status' aria-live='polite' hidden></p>${contents}</nav>${body}`;
  }
}
