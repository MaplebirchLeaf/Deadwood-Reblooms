import type { PhoneState } from '../modules/Equipment/Phone';

const retired = 'Deadwood Reblooms Whitney Soundcheck';
const flat = 'Whitney Home Knock';

export default class Whitney {
  public static restore(variables: Record<string, any>, moment?: { title: string }): void {
    if (moment?.title === retired) moment.title = flat;
    for (const state of [variables, variables.frozenValues]) {
      if (state?.passage === retired) state.passage = flat;
      if (state?.Romance?.whitney) delete state.Romance.whitney.riff;
      const phone: PhoneState | undefined = state?.Equipment?.phone;
      if (Array.isArray(phone?.messages)) {
        const oldInvitation = phone.messages.findIndex(message => message.topic === 'riff' && (message.contact ?? phone.contacts?.[0]) === 'Whitney');
        if (oldInvitation >= 0) phone.messages.splice(oldInvitation, 1);
      }
    }
  }
}
