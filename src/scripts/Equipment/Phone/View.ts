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
    document.addEventListener(
      'toggle',
      event => {
        const phone = event.target;
        if (!(phone instanceof HTMLDetailsElement) || !phone.matches(handset)) return;
        if (!phone.open) {
          phone.querySelector('section')?.remove();
        } else if (this.core.get('Equipment')?.phone.ready) {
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

  private open(phone: HTMLDetailsElement): void {
    if (phone.querySelector('section')) return;
    const { Macro, Wikifier } = this.core.SugarCube;
    phone.append(Wikifier.wikifyEval('<<deadwood-reblooms-phone-screen>>'));
    const screen = phone.querySelector<HTMLElement>('section')!;
    const page = screen.querySelector<HTMLElement>('.deadwood-reblooms-phone-page')!;
    const title = screen.querySelector<HTMLElement>('.deadwood-reblooms-phone-title')!;
    const back = screen.querySelector<HTMLButtonElement>('[data-phone-back]')!;
    const model = this.core.get('Equipment')!.phone;
    const history: Page[] = [{ app: 'home' }];

    const render = (from?: Page) => {
      const current = history.at(-1)!;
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
      back.hidden = current.app === 'home';
      this.theme.controls(screen);
      page.scrollTop = 0;
      const log = page.querySelector<HTMLElement>('[role="log"]');
      if (log) log.scrollTop = log.scrollHeight;
      const target =
        from &&
        Array.from(page.querySelectorAll<HTMLButtonElement>('[data-phone-open]')).find(
          button => button.dataset.phoneOpen === from.app && (!button.dataset.phoneContact || button.dataset.phoneContact === from.contact)
        );
      if (target) target.focus();
      else page.focus({ preventScroll: true });
    };

    screen.addEventListener('phonecall', () => {
      if (['home', 'incoming', 'contact'].includes(history.at(-1)!.app)) render();
    });
    screen.addEventListener('click', event => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      if (!button || button.disabled) return;
      const contact = button.dataset.phoneContact ?? history.at(-1)?.contact;
      if (button.hasAttribute('data-phone-back') && history.length > 1) {
        render(history.pop());
      } else if (button.hasAttribute('data-phone-clear')) {
        this.theme.set(screen, null);
      } else if (button.dataset.phoneCall === 'answered' || button.dataset.phoneCall === 'declined') {
        if (contact && model.calls.respond(contact, button.dataset.phoneKey!, button.dataset.phoneCall) && button.dataset.phoneCall === 'declined') history.pop();
        this.refreshCall();
      } else if (button.dataset.phoneAnswer) {
        if (contact && model.has(contact) && model.sms.answer(contact, button.dataset.phoneAnswer, Number(button.dataset.phoneSent))) render();
      } else if (button.dataset.phoneQuestion) {
        if (contact && model.has(contact) && model.sms.send(contact, button.dataset.phoneQuestion)) render();
      } else {
        const { phoneOpen: next, phoneDetail: detail } = button.dataset;
        if (next && model.ready && model.apps.allows(next) && Macro.has(appPrefix + next)) {
          if (button.hasAttribute('data-phone-replace')) history.pop();
          const recipient = contact && model.has(contact) ? contact : undefined;
          history.push({ app: next, contact: detail ? undefined : recipient, callKey: button.dataset.phoneKey });
          if (detail && model.apps.allows(detail) && Macro.has(appPrefix + detail)) history.push({ app: detail, contact: recipient });
          render();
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
