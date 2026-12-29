import Theme from './Theme';

interface Page {
  app: string;
  contact?: string;
  key?: string;
}

const handset = 'details.deadwood-reblooms-handset';

export default class View {
  private readonly theme: Theme;

  public constructor(private readonly core: typeof maplebirch) {
    this.theme = new Theme(core);
  }

  public bind(): void {
    const phone = this.core.get('Equipment')!.phone;
    phone.sms.onIncoming = contact => {
      const slot = document.querySelector<HTMLDetailsElement>(handset);
      if (!slot) return;
      slot.querySelector('summary')!.dataset.unread = 'true';
      if (slot.open) slot.querySelector('section')?.dispatchEvent(new CustomEvent('phonesms', { detail: contact }));
    };
    document.addEventListener(
      'toggle',
      event => {
        const slot = event.target;
        if (!(slot instanceof HTMLDetailsElement) || !slot.matches(handset)) return;
        if (!slot.open) slot.querySelector('section')?.remove();
        else if (!phone.ready) slot.open = false;
        else if (!slot.querySelector('section')) this.open(slot);
      },
      true
    );
    document.addEventListener('click', event => {
      const slot = document.querySelector<HTMLDetailsElement>(handset);
      if (!slot) return;
      if (!event.composedPath().includes(slot)) slot.open = false;
      else if (!phone.ready) event.preventDefault();
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || this.core.SugarCube.Dialog.isOpen()) return;
      const slot = document.querySelector<HTMLDetailsElement>(handset + '[open]');
      if (!slot) return;
      event.preventDefault();
      slot.open = false;
      slot.querySelector('summary')!.focus();
    });
  }

  public refreshCall(): void {
    const slot = document.querySelector(handset);
    if (!slot) return;
    const phone = this.core.get('Equipment')!.phone;
    const caller = phone.calls.ringing;
    const button = slot.querySelector('summary')!;
    button.dataset.unread = String(phone.sms.hasUnread || !!phone.calls.missed);
    button.dataset.ringing = String(!!caller);
    button.title = caller ? lanSwitch('Call from ' + phone.contacts.name(caller), phone.contacts.name(caller) + '来电') : lanSwitch('Phone', '手机');
    button.setAttribute('aria-label', button.title);
    slot.querySelector('section')?.dispatchEvent(new Event('phonecall'));
  }

  private open(slot: HTMLDetailsElement): void {
    const phone = this.core.get('Equipment')!.phone;
    slot.append(wikifier('deadwood-reblooms-phone-screen'));
    const screen = slot.querySelector('section')!;
    const page = screen.querySelector<HTMLElement>('[role="region"]')!;
    const title = screen.querySelector('h2')!;
    const back = screen.querySelector<HTMLButtonElement>('[data-phone-back]')!;
    const hangup = screen.querySelector<HTMLButtonElement>('[data-phone-call="end"]')!;
    const labels: Record<string, string> = {
      account: lanSwitch('Accounts', '账户'),
      briefing: lanSwitch('Business briefing', '经营简报'),
      transfer: lanSwitch('Transfer', '账户间转账'),
      theme: lanSwitch('Theme', '主题'),
      agenda: lanSwitch('Calendar', '日程'),
      home: lanSwitch('Apps', '应用'),
      contacts: lanSwitch('Contacts', '联系人'),
      messages: lanSwitch('Messages', '短信')
    };
    const history: Page[] = [{ app: 'home' }];
    let call: Page | undefined;

    const render = (from?: Page) => {
      const { app, contact, key } = call ?? history.at(-1)!;
      const args = [contact, key].filter(Boolean).map(value => JSON.stringify(value));
      screen.dataset.screen = app;
      back.hidden = !!call || app === 'home';
      hangup.hidden = app !== 'call';
      title.textContent = contact ? phone.contacts.name(contact) : labels[app];
      page.setAttribute('aria-label', title.textContent);
      page.replaceChildren(wikifier('deadwood-reblooms-phone-app-' + app, ...args));
      page.scrollTop = 0;
      if (app === 'theme') this.theme.controls(screen);
      if (app === 'thread') {
        const log = page.querySelector<HTMLElement>('[role="log"]')!;
        log.scrollTop = log.scrollHeight;
      }
      if (app === 'thread' || app === 'call') slot.querySelector('summary')!.dataset.unread = String(phone.sms.hasUnread || !!phone.calls.missed);
      const target =
        from &&
        Array.from(page.querySelectorAll<HTMLButtonElement>('[data-phone-open]')).find(
          button => button.dataset.phoneOpen === from.app && (!button.dataset.phoneContact || button.dataset.phoneContact === from.contact)
        );
      if (target) target.focus();
      else page.focus({ preventScroll: true });
    };

    const ringing = () => {
      if (call?.app === 'call') return;
      const contact = phone.calls.ringing;
      call = contact ? { app: 'incoming', contact, key: phone.calls.record(contact)!.key } : undefined;
      render();
    };
    const atBottom = (log: HTMLElement) => log.scrollHeight - log.clientHeight - log.scrollTop <= 2;
    screen.addEventListener('phonecall', ringing);
    screen.addEventListener('phonesms', event => {
      if (call || !phone.ready) return;
      const { app, contact } = history.at(-1)!;
      if (app === 'home' || app === 'messages') return render();
      if (app !== 'thread' || contact !== (event as CustomEvent<string>).detail) return;
      if (atBottom(page.querySelector<HTMLElement>('[role="log"]')!)) render();
      else page.querySelector<HTMLButtonElement>('[data-phone-latest]')!.hidden = false;
    });
    page.addEventListener(
      'scroll',
      event => {
        const log = event.target;
        if (log instanceof HTMLElement && log.matches('[role="log"]') && atBottom(log) && page.querySelector('[data-phone-latest]:not([hidden])')) render();
      },
      true
    );
    screen.addEventListener('submit', event => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement) || !form.matches('.deadwood-reblooms-phone-transfer')) return;
      event.preventDefault();
      const finance = this.core.get('Finance');
      if (!finance || !form.isConnected || !form.reportValidity()) return;
      const data = new FormData(form);
      const to = data.get('to');
      const amount = Number(data.get('amount'));
      if (to !== 'bank' && to !== 'brokerage') return;
      const result = phone.ready && !V.frozenValues ? finance.market.transfer(to, amount) : 'phone-unavailable';
      if (result === 'ok') {
        finance.refresh('phone');
        form.replaceWith(wikifier('deadwood-reblooms-phone-transfer-receipt', JSON.stringify(to), Math.round(amount * 100)));
      } else form.querySelector('[role="status"]')!.replaceChildren(wikifier('deadwood-reblooms-finance-result', JSON.stringify(result)));
    });
    screen.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      if (!button || button.disabled || button.hidden || !phone.ready) return;
      if (button === back) return render(history.pop());
      const { phoneContact, phoneOpen, phoneCall, phoneQuestion, phoneAsk } = button.dataset;
      const contact = phoneContact ?? call?.contact ?? history.at(-1)?.contact;
      if (contact && !(phoneOpen === 'contact' ? phone.has(contact) : phone.sms.available(contact))) return;

      if (button.hasAttribute('data-phone-clear')) {
        this.theme.set(screen, null);
      } else if (button === hangup) {
        call = undefined;
        ringing();
      } else if (call?.key && contact && (phoneCall === 'answered' || phoneCall === 'declined')) {
        if (phone.calls.respond(contact, call.key, phoneCall) && phoneCall === 'answered') {
          call.app = 'call';
          render();
        }
        this.refreshCall();
      } else if (phoneAsk && contact) {
        page.querySelector('[role="status"]')!.textContent = phone.calls.ask(contact, phoneAsk, call?.key);
        if (phoneAsk === 'coming' || phoneAsk === 'cancel') page.querySelectorAll('[data-phone-ask]').forEach(option => option.remove());
        else button.remove();
      } else if (button.dataset.phoneInvite && contact) {
        phone.agenda.answer(contact, button.dataset.phoneInvite, button.dataset.answer === 'yes');
        render();
      } else if (phoneQuestion && contact) {
        if (phone.sms.send(contact, phoneQuestion)) render();
      } else if (button.hasAttribute('data-phone-latest')) {
        render();
      } else if (phoneOpen === 'call' && contact) {
        call = { app: 'call', contact, key: phone.calls.dial(contact) };
        render();
      } else if (phoneOpen) {
        if (phoneOpen === 'thread' && history.length === 1) history.push({ app: 'messages' });
        history.push({ app: phoneOpen, contact: phoneOpen === 'account' ? undefined : contact });
        render();
      }
    });
    screen.addEventListener('change', event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !input.hasAttribute('data-phone-wallpaper')) return;
      const file = input.files?.[0];
      if (file) this.theme.set(screen, file);
      input.value = '';
    });
    ringing();
    void this.theme.load(screen);
  }
}
