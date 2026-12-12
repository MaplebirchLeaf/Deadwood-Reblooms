import Wardrobe from '../Equipment/Wardrobe';
import LostLamb from './Kylar/LostLamb';

class Kylar {
  public readonly lostLamb: LostLamb;

  public constructor(readonly core: typeof maplebirch) {
    this.lostLamb = new LostLamb(core);
  }

  private get available(): boolean {
    return C.npc.Kylar.state === 'active' && !this.core.get('Finance')?.realEstate.residents.address('Kylar');
  }

  // 原版舞台剧入口在演出当日 17:00–21:00 开放。
  private get showNight(): boolean {
    const role = V.englishPlayRoles?.Kylar;
    return V.englishPlay === 'ongoing' && V.englishPlayDays === 0 && !!role && role !== 'none';
  }

  /** 原版傍晚未指定去处时才补庄园日常，学校的排练和演出优先。 */
  public get atManor(): boolean {
    if (!this.available) return false;
    const { area } = window.getKylarLocation();
    return area === 'manor_bedroom' || (area === 'unknown' && Time.hour >= 18 && (!this.showNight || Time.hour >= 21));
  }

  /** 卧室里也能遇上睡着的凯拉尔。原版从 18:00 起才可在电脑前搭话。 */
  public get awake(): boolean {
    return Time.hour >= 18 && this.atManor;
  }

  public get gameTonight(): boolean {
    return this.available && !this.showNight && V.kylar_sleep_abduction === 1 && V.Romance.kylar.stay_invited && window.isLoveInterest('Kylar') && V.Romance.kylar.game_day !== Time.days;
  }

  public get canGarden(): boolean {
    return this.available && V.Romance.kylar.stay_invited && window.isLoveInterest('Kylar') && !Time.schoolTime && Time.hour >= 8 && Time.hour < 9;
  }

  public get canMeetInBath(): boolean {
    const state = V.Romance.kylar;
    return this.atManor && state.stay_invited && state.bath_day === Time.days && state.bath_encounter && Time.hour >= 18 && Time.hour < 23;
  }

  public preInit(): void {
    this.core.npc.Pregnancy.add('Kylar', { canBePregnant: true });
  }

  public openWardrobe(): void {
    Wardrobe.open('kylar_manor', lanSwitch("Kylar's wardrobe", '凯拉尔的衣柜'), 20, true);
  }

  public get missedGame() {
    return this.core.get('Equipment')?.phone.sms.missed('Kylar', 'game_night', V.Romance.kylar.game_day);
  }
}

export default Kylar;
