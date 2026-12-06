import CourtshipContacts from './CourtshipContacts';
import PhoneView from './View';

export default function Phone(maplebirch: typeof window.maplebirch): void {
  CourtshipContacts(maplebirch);
  const view = new PhoneView(maplebirch);
  view.bind();
  const phone = maplebirch.get('Equipment')!.phone;
  maplebirch.dynamic.regTimeEvent('onAfter', ':deadwood-reblooms-phone', {
    action: ({ passed }) => {
      phone.sms.receive();
      if (passed) {
        view.refreshInvitation();
        if (phone.calls.receive()) view.refreshCall();
      }
    }
  });
  maplebirch.tool.inject({
    locationPassage: {
      'Shopping Centre Top': [
        {
          srcmatch: /<<shopicon "closed">>[^\r\n]*?\|EmptyStore\]\]>>[^\r\n]*?<<\/link>>(?=\s*<br>\s*<<\/if>>)/,
          to: '<<deadwood-reblooms-phone-store>>',
          expected: 1
        }
      ],
      'Avery Valentines 9': [
        {
          srcmatchgroup: /(\/\* Phone \*\/\r?\n)([^\r\n]+)(?=\r?\n\s*<br><br>)/,
          to: '$1<<if maplebirch.get("Equipment")?.phone.owned>><<lanSwitch "You keep your number to yourself." "你没有把号码给对方。">><<else>>$2<</if>>',
          expected: 1
        }
      ]
    }
  });
}
