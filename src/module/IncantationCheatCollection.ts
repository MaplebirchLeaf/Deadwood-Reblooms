import type { Module, Transaction } from '@scml-dol-maplebirch/types';

type CheatStore = Pick<ReturnType<Transaction<'readwrite'>['objectStore']>, 'add' | 'put' | 'delete' | 'clear'>;

interface Cheat {
  name: string;
  code: string;
  type: 'twine' | 'javascript';
  favorite?: boolean;
}

export default class IncantationCheatCollection implements Module {
  public constructor(private readonly core: typeof maplebirch) {
    this.core.once(':indexedDB', () => this.core.idb('cheats', { keyPath: 'name' }));
  }

  public preInit(): void {
    this.core.tool.onInit(() => {
      setup.maplebirch.content.push('<<deadwood-reblooms-cheats>>');
    });
  }

  public bind(): void {
    const root = document.getElementById('deadwood-reblooms-cheats');
    if (root) void new CheatPanel(root, this.core).load();
  }
}

class CheatPanel {
  private items: Cheat[] = [];
  private editing?: string;
  private order = 0;
  private timer?: number;
  private readonly name: HTMLInputElement;
  private readonly code: HTMLInputElement;
  private readonly query: HTMLInputElement;
  private readonly save: HTMLButtonElement;
  private readonly list: HTMLElement;
  private readonly status: HTMLElement;

  public constructor(
    root: HTMLElement,
    private readonly core: typeof maplebirch
  ) {
    this.name = root.querySelector('#deadwood-reblooms-cheat-name')!;
    this.code = root.querySelector('#deadwood-reblooms-cheat-code')!;
    this.query = root.querySelector('[data-query]')!;
    this.list = root.querySelector('.settingsGrid')!;
    this.status = root.querySelector('[role=status]')!;
    this.save = root.querySelector('[data-save]')!;
    this.save.onclick = () => this.submit();
    root.querySelector<HTMLButtonElement>('[data-clear]')!.onclick = () => this.clear();
    root.querySelector<HTMLButtonElement>('[data-search]')!.onclick = () => this.render();
    root.querySelector<HTMLButtonElement>('[data-sort]')!.onclick = () => {
      this.order = (this.order + 1) % 5;
      this.render();
    };
    const input = root.querySelector<HTMLInputElement>('input[type=file]')!;
    root.querySelector<HTMLButtonElement>('[data-export]')!.onclick = () => this.export();
    root.querySelector<HTMLButtonElement>('[data-import]')!.onclick = () => input.click();
    input.onchange = () => {
      const file = input.files?.[0];
      input.value = '';
      if (file) void this.import(file);
    };
  }

  private type(code: string): Cheat['type'] {
    return code.startsWith('<<') ? 'twine' : 'javascript';
  }

  private decode(text: string): Cheat[] {
    const rows: unknown = JSON.parse(LZString.decompressFromBase64(text.trim()) ?? 'null');
    const commands = new Map<string, Cheat>();
    if (!Array.isArray(rows)) return [];
    for (const row of rows) {
      if (typeof row?.name !== 'string' || typeof row.code !== 'string') continue;
      const name = row.name.trim();
      const code = row.code.trim();
      if (!name || !code || commands.has(name)) continue;
      const type = row.type === 'twine' || row.type === 'javascript' ? row.type : this.type(code);
      commands.set(name, { name, code, type, favorite: Boolean(row.favorite) });
    }
    return [...commands.values()];
  }

  private link(text: string, color: string, click: () => void): HTMLAnchorElement {
    const link = document.createElement('a');
    link.className = `macro-link link-internal ${color}`;
    link.textContent = text;
    $(link).ariaClick({ role: 'button' }, click);
    return link;
  }

  private notify(success: boolean, text: string): void {
    clearTimeout(this.timer);
    this.status.classList.toggle('green', success);
    this.status.classList.toggle('red', !success);
    this.status.textContent = text;
    this.timer = window.setTimeout(() => this.status.replaceChildren(), 3000);
  }

  private read(): Promise<Cheat[]> {
    return this.core.with('cheats', 'readonly', tx => tx.objectStore('cheats').getAll());
  }

  public async load(): Promise<void> {
    try {
      this.items = await this.read();
    } catch {
      return this.notify(false, this.core.t('deadwood-reblooms:cheats.loadFailed'));
    }
    this.render();
  }

  private async write(change: (store: CheatStore) => Promise<unknown>, reset = false): Promise<boolean> {
    try {
      this.items = await this.core.with('cheats', 'readwrite', async tx => {
        const store = tx.objectStore('cheats');
        await change(store);
        return store.getAll();
      });
    } catch {
      this.notify(false, this.core.t('deadwood-reblooms:cheats.saveFailed'));
      return false;
    }
    if (reset || (this.editing && !this.items.some(item => item.name === this.editing))) this.edit();
    this.render();
    return true;
  }

  private edit(item?: Cheat): void {
    this.editing = item?.name;
    this.name.value = item?.name ?? '';
    this.code.value = item?.code ?? '';
    this.save.textContent = this.core.t(item ? 'modify' : 'create').toUpperFirst();
  }

  private async submit(): Promise<void> {
    const name = this.name.value.trim();
    const code = this.code.value.trim();
    if (!name || !code) return this.notify(false, this.core.t('deadwood-reblooms:cheats.missingFields'));
    if (name !== this.editing && this.items.some(item => item.name === name)) return this.notify(false, this.core.t('deadwood-reblooms:cheats.duplicateName'));
    const previous = this.items.find(item => item.name === this.editing);
    const item = { name, code, type: this.type(code), favorite: Boolean(previous?.favorite) };
    await this.write(async store => {
      if (previous?.name === name) return store.put(item);
      if (previous) await store.delete(previous.name);
      return store.add(item);
    }, true);
  }

  private render(): void {
    const term = this.query.value.trim().toLowerCase();
    const items = this.items.filter(item => !term || item.name.toLowerCase().includes(term) || item.code.toLowerCase().includes(term));
    items.sort((a, b) => {
      const priority = Number(Boolean(b.favorite)) - Number(Boolean(a.favorite));
      if (priority || !this.order) return priority;
      const key = this.order <= 2 ? 'name' : 'type';
      return a[key].localeCompare(b[key]) * (this.order % 2 ? 1 : -1);
    });
    this.list.replaceChildren(...items.map(item => this.card(item)));
  }

  private card(item: Cheat): HTMLElement {
    const card = document.createElement('div');
    card.className = 'settingsToggleItem';
    const favorite = document.createElement('span');
    favorite.className = 'right';
    const star = this.link(item.favorite ? '★' : '☆', item.favorite ? 'gold' : 'blue', () => this.write(store => store.put({ ...item, favorite: !item.favorite })));
    star.title = this.core.t(item.favorite ? 'deadwood-reblooms:cheats.unstar' : 'deadwood-reblooms:cheats.star');
    favorite.append(star);
    const name = this.link(item.name, 'strawberry', () => this.edit(this.editing === item.name ? undefined : item));
    const preview = document.createElement('code');
    preview.className = 'p-2 my-2';
    preview.dataset.type = item.type === 'twine' ? 'Twine' : 'JS';
    preview.textContent = item.code.length > 50 ? item.code.slice(0, 50) + '...' : item.code;
    const execute = this.link(this.core.t('execute').toUpperFirst(), 'teal', () => {
      const { success } = this.core.tool.console.execute(item.type, item.code);
      this.notify(success, this.core.t(success ? 'deadwood-reblooms:cheats.executed' : 'deadwood-reblooms:cheats.executeFailed'));
    });
    card.append(favorite, name, preview, execute);
    if (!item.favorite) {
      card.append(
        ' | ',
        this.link(this.core.t('delete').toUpperFirst(), 'red', () => {
          this.confirm(card, String.format(this.core.t('deadwood-reblooms:cheats.confirmDelete'), item.name), () => this.write(store => store.delete(item.name)), preview);
        })
      );
    }
    return card;
  }

  private confirm(card: HTMLElement, message: string, accept: () => void, preview?: HTMLElement): void {
    const prompt = document.createElement('div');
    prompt.className = 'red';
    prompt.textContent = message;
    card.replaceChildren(prompt);
    if (preview) card.append(preview);
    card.append(
      this.link(this.core.t('confirm').toUpperFirst(), 'teal', accept),
      ' | ',
      this.link(this.core.t('cancel').toUpperFirst(), 'blue', () => this.render())
    );
  }

  private clear(): void {
    const keys = this.items.filter(item => !item.favorite).map(item => item.name);
    if (!keys.length) return;
    const card = document.createElement('div');
    card.className = 'settingsToggleItem';
    this.confirm(card, String.format(this.core.t('deadwood-reblooms:cheats.confirmClear'), keys.length), () => {
      this.query.value = '';
      void this.write(async store => {
        for (const key of keys) await store.delete(key);
      });
    });
    this.list.replaceChildren(card);
  }

  private async export(): Promise<void> {
    try {
      const now = new Date();
      const stamp = [now.getMonth() + 1, now.getDate(), now.getHours(), now.getMinutes(), now.getSeconds()].map(n => String(n).padStart(2, '0'));
      const filename = `IncantationCheatCollection-${now.getFullYear()}${stamp.slice(0, 2).join('')}-${stamp.slice(2).join('')}.cheat`;
      const data = LZString.compressToBase64(JSON.stringify(await this.read()));
      window.saveAs(new Blob([data], { type: 'text/plain;charset=UTF-8' }), filename);
      this.notify(true, this.core.t('deadwood-reblooms:cheats.exported'));
    } catch {
      this.notify(false, this.core.t('deadwood-reblooms:cheats.exportFailed'));
    }
  }

  private async import(file: File): Promise<void> {
    let items: Cheat[];
    try {
      items = file.name.toLowerCase().endsWith('.cheat') ? this.decode(await file.text()) : [];
    } catch {
      items = [];
    }
    if (!items.length) return this.notify(false, this.core.t('deadwood-reblooms:cheats.invalidFile'));
    this.query.value = '';
    const imported = await this.write(async store => {
      await store.clear();
      for (const item of items) await store.add(item);
    }, true);
    if (imported) this.notify(true, String.format(this.core.t('deadwood-reblooms:cheats.imported'), items.length));
  }
}
