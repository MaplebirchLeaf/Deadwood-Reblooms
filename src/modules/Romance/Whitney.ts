import type { Message } from '../Equipment/Phone/Messages';

declare global {
  interface Window {
    whitneyHasFriendsOver(): boolean;
  }
}

class Whitney {
  public constructor(readonly core: typeof maplebirch) {}

  public preInit(): void {
    this.core.npc.Pregnancy.add('Whitney', { canBePregnant: true });
  }

  public get available(): boolean {
    return V.whitneyromance === 1 && this.active;
  }

  private get active(): boolean {
    const whitney = C.npc.Whitney;
    return whitney?.init === 1 && (whitney.state === 'active' || whitney.state === 'rescued');
  }

  private get ready(): boolean {
    return !!V.Romance?.whitney && this.active && !(V.nextPassage || V.nextPassageCheck || V.combat || V.possessed || V.eventforced || V.replayScene || V.statFreeze || V.frozenValues);
  }

  public get park(): boolean {
    return this.ready && V.location === 'park' && Time.dayState === 'day' && V.exposed <= 0 && V.Romance.whitney.park_day !== Time.days;
  }

  public get room(): boolean {
    return this.ready && V.whitneyromance === 1 && V.location === 'flats' && (Time.dayState === 'dawn' || Time.dayState === 'day') && !window.whitneyHasFriendsOver();
  }

  public get door(): boolean {
    if (!this.room || V.exposed > 0 || (V.whitney_home_stage ?? 0) < 3 || C.npc.Whitney.love < 20 || V.Romance.whitney.flats_day === Time.days) return false;
    return Time.dayState === 'dawn' || (Weather.precipitation === 'none' && !Time.schoolDay);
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
