import PhoneTheme from './Theme';

interface Page {
  app: string;
  contact?: string;
  callKey?: string;
}

const handset = 'details.deadwood-reblooms-handset';
const appPrefix = 'deadwood-reblooms-phone-app-';

export default class PhoneView {
  private readonly theme: PhoneTheme;

  public constructor(private readonly core: typeof maplebirch) {
    this.theme = new PhoneTheme(core);
  }

  public bind(): void {
    const sms = this.core.get('Equipment')!.phone.sms;
    let incoming: Set<string> | undefined;
    sms.onIncoming = contact => {
      if (incoming) {
        incoming.add(contact);
        return;
      }
      const contacts = (incoming = new Set([contact]));
      queueMicrotask(() => {
        incoming = undefined;
        document.querySelector(handset + '[open] section')?.dispatchEvent(new CustomEvent('phonesms', { detail: contacts }));
      });
    };
    document.addEventListener(
      'toggle',
      event => {
        const phone = event.target;
        if (!(phone instanceof HTMLDetailsElement) || !phone.matches(handset)) return;
        if (!phone.open) {
          phone.querySelector('section')?.remove();
        } else if (this.core.get('Equipment')!.phone.ready) {
          this.open(phone);
        } else {
          phone.open = false;
        }
      },
      true
    );
    document.addEventListener('click', event => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (target.closest('#deadwood-reblooms-phone-button[aria-disabled="true"]')) event.preventDefault();
      const phone = document.querySelector<HTMLDetailsElement>(handset + '[open]');
      if (phone && !event.composedPath().includes(phone)) phone.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      const phone = document.querySelector<HTMLDetailsElement>(handset + '[open]');
      if (phone && !this.core.SugarCube.Dialog.isOpen()) {
        event.preventDefault();
        this.close(phone);
      }
    });
  }

  private close(phone: HTMLDetailsElement): void {
    phone.open = false;
    phone.querySelector('summary')?.focus();
  }

  public refreshCall(): void {
    const phone = document.querySelector<HTMLDetailsElement>(handset);
    const button = phone?.querySelector('summary');
    if (!button) return;
    const model = this.core.get('Equipment')!.phone;
    const caller = model.calls.ringing;
    button.dataset.ringing = String(!!caller);
    button.title = caller ? lanSwitch('Call from ' + caller, model.contacts.name(caller) + '来电') : lanSwitch('Phone', '手机');
    button.setAttribute('aria-label', button.title);
    phone?.querySelector('section')?.dispatchEvent(new Event('phonecall'));
  }

  private atBottom(log: HTMLElement): boolean {
    return log.scrollHeight - log.clientHeight - log.scrollTop <= 2;
  }

  public refreshInvitation(): void {
    const replies = document.querySelector<HTMLElement>(handset + '[open] [data-phone-replies]:has([data-phone-answer="coming"])');
    const contact = replies?.dataset.phoneReplies;
    if (!replies || !contact) return;
    const sms = this.core.get('Equipment')!.phone.sms;
    if (sms.answers(contact).includes('coming') || sms.thread(contact).some(message => message.unread)) return;
    const log = replies.previousElementSibling as HTMLElement;
    const follow = this.atBottom(log);
    replies.replaceWith(this.core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-phone-replies ${JSON.stringify(contact)}>>`));
    if (follow) log.scrollTop = log.scrollHeight;
  }

  private open(phone: HTMLDetailsElement): void {
    if (phone.querySelector('section')) return;
    const { Macro, Wikifier } = this.core.SugarCube;
    phone.append(Wikifier.wikifyEval('<<deadwood-reblooms-phone-screen>>'));
    const screen = phone.querySelector<HTMLElement>('section')!;
    const page = screen.querySelector<HTMLElement>('.deadwood-reblooms-phone-page')!;
    const title = screen.querySelector<HTMLElement>('.deadwood-reblooms-phone-title')!;
    const back = screen.querySelector<HTMLButtonElement>('[data-phone-back]')!;
    const hangup = screen.querySelector<HTMLButtonElement>('[data-phone-call="end"]')!;
    const model = this.core.get('Equipment')!.phone;
    const history: Page[] = [{ app: 'home' }];
    const ringing = (contact?: string, key?: string) => !!contact && model.state?.calls?.[contact]?.key === key && model.calls.ringing === contact;

    const render = (from?: Page, refresh = false) => {
      const current = history.at(-1)!;
      const scroll = refresh ? page.scrollTop : 0;
      const focused = refresh && page.contains(document.activeElement) ? document.activeElement : null;
      const args = [current.contact, current.callKey]
        .filter(Boolean)
        .map(value => ' ' + JSON.stringify(value))
        .join('');
      const content = Wikifier.wikifyEval(`<<${appPrefix}${current.app}${args}>>`);
      const heading = content.querySelector('h2');
      title.replaceChildren();
      if (heading) title.append(heading);
      screen.dataset.screen = current.app;
      page.replaceChildren(content);
      page.setAttribute('aria-label', heading?.textContent || lanSwitch('Apps', '应用'));
      back.hidden = ['home', 'incoming', 'call'].includes(current.app);
      hangup.hidden = current.app !== 'call';
      this.theme.controls(screen);
      page.scrollTop = scroll;
      const log = page.querySelector<HTMLElement>('[role="log"]');
      if (log) log.scrollTop = log.scrollHeight;
      if (refresh) {
        if (focused instanceof HTMLButtonElement) {
          const data = Object.entries(focused.dataset);
          const same = Array.from(page.querySelectorAll<HTMLButtonElement>('button')).find(
            button => Object.keys(button.dataset).length === data.length && data.every(([key, value]) => button.dataset[key] === value)
          );
          (same && !same.hidden ? same : page).focus({ preventScroll: true });
        } else if (focused && !focused.isConnected) page.focus({ preventScroll: true });
        return;
      }
      const target =
        from &&
        Array.from(page.querySelectorAll<HTMLButtonElement>('[data-phone-open]')).find(
          button => button.dataset.phoneOpen === from.app && (!button.dataset.phoneContact || button.dataset.phoneContact === from.contact)
        );
      if (target) target.focus();
      else page.focus({ preventScroll: true });
    };

    screen.addEventListener('phonesms', event => {
      const current = history.at(-1)!;
      if (!model.ready) return;
      if (current.app === 'home' || current.app === 'messages') return render(undefined, true);
      const contact = current.contact;
      const incoming = (event as CustomEvent<Set<string>>).detail;
      if (current.app !== 'thread' || !contact || !incoming.has(contact) || !model.sms.thread(contact).some(message => message.unread)) return;
      const log = page.querySelector<HTMLElement>('[role="log"]')!;
      if (this.atBottom(log)) render(undefined, true);
      else page.querySelector<HTMLButtonElement>('[data-phone-latest]')!.hidden = false;
    });
    page.addEventListener(
      'scroll',
      event => {
        const log = event.target;
        if (log instanceof HTMLElement && log.matches('[role="log"]') && page.querySelector('[data-phone-latest]:not([hidden])') && this.atBottom(log)) render(undefined, true);
      },
      true
    );

    screen.addEventListener('phonecall', () => {
      const current = history.at(-1)!;
      if (current.app === 'incoming' && !ringing(current.contact, current.callKey)) {
        render(history.pop());
      } else if (current.app === 'home' || current.app === 'contacts') render();
    });
    screen.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      if (!button || button.disabled || button.hidden) return;
      const contact = button.dataset.phoneContact ?? history.at(-1)?.contact;
      if ((button === back || button === hangup) && history.length > 1) {
        render(history.pop());
      } else if (button.hasAttribute('data-phone-latest')) {
        render();
      } else if (button.hasAttribute('data-phone-clear')) {
        this.theme.set(screen, null);
      } else if (button.dataset.phoneCall === 'answered' || button.dataset.phoneCall === 'declined') {
        const key = button.dataset.phoneKey;
        if (contact && key && model.calls.respond(contact, key, button.dataset.phoneCall) && button.dataset.phoneCall === 'answered') {
          history[history.length - 1] = { app: 'call', contact, callKey: key };
          render();
        }
        this.refreshCall();
      } else if (button.dataset.phoneArrange && contact && history.at(-1)?.app === 'call') {
        const reply = model.sms.arrange(contact, button.dataset.phoneArrange);
        render(undefined, true);
        const line = page.querySelector('[role="status"]');
        if (reply && line) line.textContent = reply;
      } else if (button.dataset.phoneAnswer) {
        if (contact && model.has(contact)) {
          model.sms.answer(contact, button.dataset.phoneAnswer, Number(button.dataset.phoneSent));
          render();
        }
      } else if (button.dataset.phoneQuestion) {
        if (contact && model.has(contact) && model.sms.send(contact, button.dataset.phoneQuestion)) render();
      } else {
        const { phoneOpen: next, phoneDetail: detail } = button.dataset;
        if (next && model.ready && model.apps.allows(next) && Macro.has(appPrefix + next)) {
          const recipient = contact && model.has(contact) ? contact : undefined;
          if (next === 'incoming' && !ringing(recipient, button.dataset.phoneKey)) return;
          if (button.hasAttribute('data-phone-replace')) history.pop();
          const callKey = next === 'call' && recipient ? model.calls.dial(recipient) : button.dataset.phoneKey;
          history.push({ app: next, contact: detail ? undefined : recipient, callKey });
          if (detail && model.apps.allows(detail) && Macro.has(appPrefix + detail)) history.push({ app: detail, contact: recipient });
          render();
          if (next === 'call' && callKey) this.refreshCall();
        }
      }
    });
    screen.addEventListener('change', event => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !input.hasAttribute('data-phone-wallpaper')) return;
      const file = input.files?.[0];
      if (file) this.theme.set(screen, file);
      input.value = '';
    });
    render();
    void this.theme.load(screen);
  }
}
