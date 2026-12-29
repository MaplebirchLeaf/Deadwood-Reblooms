import View from '@/module/Equipment/Phone/View';
import Personal from './Phone/Personal';
import Business from './Phone/Business';
import Forest from './Phone/Forest';
import School from './Phone/School';
import Town from './Phone/Town';

export default function Phone(core: typeof maplebirch): void {
  const phone = core.get('Equipment')!.phone;
  Personal(core, phone);
  Business(core, phone);
  Forest(core, phone);
  School(core, phone);
  Town(core, phone);
  const finance = core.get('Finance');
  if (finance) finance.notify = notice => phone.sms.notify(notice);
  const view = new View(core);
  view.bind();
  core.tool.addTo('BeforeLinkZone', { passage: 'Shopping Centre Top', widget: 'deadwood-reblooms-phone-store' });
  const receive = () => {
    if (!phone.owned || V.replayScene || V.statFreeze || V.frozenValues) return;
    const numbers = phone.numbers;
    for (const id of numbers) {
      phone.sms.receive(id);
      phone.agenda.receive(id);
    }
    if (phone.calls.receive(numbers)) view.refreshCall();
  };
  core.dynamic.Time.add('onAfter', 'deadwood-reblooms-phone', { cond: data => !!data.passed, action: receive });
  core.dynamic.Time.add('onTimeTravel', 'deadwood-reblooms-phone-travel', { cond: data => data.direction === 'forward' && !!data.passed, action: receive, priority: -1 });
}
