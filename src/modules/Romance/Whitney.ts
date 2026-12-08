import type { Message } from '../Equipment/Phone/Messages';

class Whitney {
  public constructor(readonly core: typeof maplebirch) {}

  public preInit(): void {
    this.core.npc.Pregnancy.add('Whitney', { canBePregnant: true });
  }

  public get available(): boolean {
    return V.whitneyromance === 1 && ['active', 'rescued'].includes(C.npc.Whitney.state);
  }

  public reunite(): void {
    const state = V.Romance.whitney;
    if (state.rescued && state.aftercare_day >= 0) state.reunited = true;
  }

  public get breakfastInvitation(): Message | undefined {
    const phone = this.core.get('Equipment')?.phone;
    return phone?.has('Whitney') ? phone.sms.thread('Whitney').find(message => message.topic === 'breakfast') : undefined;
  }

  public breakfastOpen(invitation: Message): boolean {
    if (!this.available || (V.whitney_home_stage ?? 0) < 3 || invitation.topic !== 'breakfast' || invitation.discussed) return false;
    const days = new DateTime(invitation.sent_at).dayDifference(Time.date);
    return days === 0 || (days === 1 && Time.hour < 9);
  }

  /** 原版早餐只在七、八点从清晨进门路线进入。 */
  public meetForBreakfast(): boolean {
    if (Time.hour < 7 || V.NPCList[0]?.fullDescription !== 'Whitney' || V.combat || V.eventforced || V.nextPassage || V.nextPassageCheck || V.replayScene || V.statFreeze || V.frozenValues)
      return false;
    const invitation = this.breakfastInvitation;
    if (!invitation || invitation.answer === 'busy' || !this.breakfastOpen(invitation) || new DateTime(invitation.sent_at).dayDifference(Time.date) !== 1) return false;
    invitation.discussed = true;
    this.reunite();
    return true;
  }
}

export default Whitney;
