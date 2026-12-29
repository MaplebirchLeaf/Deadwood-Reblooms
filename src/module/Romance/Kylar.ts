import Invitations from '../DeadwoodReblooms/Invitations';
import LostLamb, { type LostLambState } from './Kylar/LostLamb';

export interface KylarState {
  game_day: number;
  tea_day: number;
  notes_day: number;
  night_day: number;
  night_scene: string;
  yard_day: number;
  sketch_day: number;
  yard_intimacy: number;
  sketch_response: '' | 'wait' | 'praise' | 'draw' | 'leave';
  prison_day: number;
  manor_moment_day: number;
  manor_visits: number;
  sketch_model_day: number;
  lost_lamb: LostLambState;
}

class Kylar {
  public readonly lostLamb: LostLamb;

  public constructor(readonly core: typeof maplebirch) {
    this.lostLamb = new LostLamb(core);
  }

  private get available(): boolean {
    return C.npc.Kylar.state === 'active' && !this.core.get('Finance')?.realEstate.residents.address('Kylar');
  }

  public get atManor(): boolean {
    return this.available && Invitations.kylarHome(this.core.npc.Schedule.get('Kylar').location);
  }

  /** 卧室里也能遇上睡着的凯拉尔。原版从 18:00 起才可在电脑前搭话。 */
  public get awake(): boolean {
    return Time.hour >= 18 && this.atManor;
  }

  public get game(): boolean {
    return (
      V.Romance.kylar.game_day !== Time.days &&
      this.awake &&
      Memories.Kylar.has('pcSleptAtManor') &&
      this.core.npc.memory('Kylar').has('deadwood-reblooms:stay') &&
      window.isLoveInterest('Kylar') &&
      !pcAreArmsBound('both')
    );
  }

  public get canGarden(): boolean {
    return this.available && maplebirch.npc.memory('Kylar').has('deadwood-reblooms:stay') && window.isLoveInterest('Kylar') && !Time.schoolTime && Time.hour >= 8 && Time.hour < 9;
  }

  public openWardrobe(): void {
    V.wardrobe_location = 'deadwood_reblooms_kylar';
    V.wardrobes[V.wardrobe_location] ??= {
      ...Object.fromEntries(setup.clothes_all_slots.map((slot: string) => [slot, []])),
      name: this.core.tool.label("Kylar's wardrobe", '凯拉尔的衣柜'),
      space: 20,
      shopSend: true,
      unlocked: true,
      isolated: true,
      transfer: true,
      locationRequirement: []
    };
  }
}
export default Kylar;
