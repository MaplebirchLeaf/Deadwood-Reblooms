import introCN from '@/assets/hint/CN/Index.md';
import introEN from '@/assets/hint/EN/Index.md';
import chapters, { type GuideSection } from './Chapters';
import View from './View';

export default class Guide {
  public constructor(private readonly core: typeof maplebirch) {}

  public bind(textbox: HTMLInputElement, content: HTMLElement): View {
    return new View(textbox, content, this.core);
  }

  public render(): string {
    const intro = lanSwitch(introEN, introCN);
    const entries = chapters();
    const escape = (text: string): string => text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
    const markdown = (text: string): string => {
      const rendered = this.core.marked.parse(text);
      return typeof rendered === 'string' ? rendered : '';
    };
    const prefix = 'deadwood-reblooms-guide-';
    const { enabledModules, disabledModules } = this.core.services.gui;
    const moduleNames = new Set([...enabledModules, ...disabledModules].map(module => module.name));
    const groups = new Map<string, GuideSection[]>();
    for (const section of entries) {
      if (section.subchapter) continue;
      const category = section.category;
      const group = groups.get(category) ?? [];
      group.push(section);
      groups.set(category, group);
    }
    const contents = [...groups]
      .map(([category, group]) => {
        const heading = category ? `<h2 class='deadwood-reblooms-guide-group-title'>${escape(category)}</h2>` : '';
        const items = group.map(section => {
          const checkbox =
            section.module && moduleNames.has(section.module)
              ? `<input type='checkbox' data-guide-module='${escape(section.module)}' aria-label='${escape(lanSwitch('Enable ' + section.title, '启用' + section.title))}' disabled>`
              : '';
          return `<li><a href='#${prefix}${escape(section.id)}'>${escape(section.title)}</a>${checkbox}</li>`;
        });
        return `<section class='deadwood-reblooms-guide-group'>${heading}<ul>${items.join('')}</ul></section>`;
      })
      .join('');
    const body = entries
      .map(
        section =>
          `<section id='${prefix}${escape(section.id)}' class='deadwood-reblooms-guide-chapter' tabindex='-1'><h2 class='deadwood-reblooms-guide-chapter-title'>${escape(section.title)}</h2>${markdown(section.content)}</section>`
      )
      .join('');
    return `<div class='deadwood-reblooms-guide-intro'>${markdown(intro)}</div><nav class='deadwood-reblooms-guide-contents' aria-label='${lanSwitch('Guide contents', '指南目录')}'><p data-guide-status role='status' aria-live='polite' hidden></p>${contents}</nav>${body}`;
  }
}
