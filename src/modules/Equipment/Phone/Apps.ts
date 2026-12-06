interface App {
  label: [string, string];
  icon: string;
  contact?: true;
  pages?: string[];
  visible?(): boolean;
}

/** 首页图标和可到达的页面共用同一个目录。业务页面由所属模块提供 Twee widget。 */
export default class Apps {
  private readonly entries = new Map<string, App>([
    ['contacts', { label: ['Contacts', '联系人'], icon: 'equipment/phone-contacts.png', pages: ['contact', 'call', 'incoming'] }],
    ['messages', { label: ['Messages', '短信'], icon: 'equipment/phone-messages.png', pages: ['thread'] }],
    ['theme', { label: ['Theme', '主题'], icon: 'equipment/phone-theme.png' }]
  ]);

  public add(id: string, app: App): void {
    this.entries.set(id, app);
  }

  public get list(): [string, App][] {
    return [...this.entries].filter(([, app]) => !app.visible || app.visible());
  }

  public allows(page: string): boolean {
    return page === 'home' || this.list.some(([id, app]) => id === page || app.pages?.includes(page));
  }
}
