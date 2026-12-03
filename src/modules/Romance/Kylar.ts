import LostLamb from './Kylar/LostLamb';

class Kylar {
  public readonly lostLamb: LostLamb;

  public constructor(readonly core: typeof maplebirch) {
    this.lostLamb = new LostLamb(core);
  }

  private get available(): boolean {
    return C.npc.Kylar.state === 'active' && !this.core.get('Finance')?.realEstate.residents.address('Kylar');
  }

  /** 夜间沿用原版卧室判断，白天使用原版地点查询。 */
  public get atManor(): boolean {
    return this.available && (Time.hour >= 18 || window.getKylarLocation().area === 'manor_bedroom');
  }

  public get gameTonight(): boolean {
    return this.available && V.kylar_sleep_abduction === 1 && V.Romance.kylar.stay_invited && window.isLoveInterest('Kylar') && V.Romance.kylar.game_day !== Time.days;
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
    const wardrobes = V.wardrobes as Record<string, Record<string, unknown>>;
    wardrobes.kylar_manor ??= {
      face: [],
      feet: [],
      hands: [],
      handheld: [],
      handheld_left: [],
      head: [],
      legs: [],
      lower: [],
      neck: [],
      over_head: [],
      over_lower: [],
      over_upper: [],
      genitals: [],
      under_lower: [],
      under_upper: [],
      upper: [],
      unlocked: true,
      shopSend: true,
      transfer: true,
      isolated: true,
      locationRequirement: [],
      space: 20,
      name: lanSwitch("Kylar's wardrobe", '凯拉尔的衣柜')
    };
    V.wardrobe_location = 'kylar_manor';
  }
}

export default Kylar;
