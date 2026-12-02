interface RemyPregnancyConversation {
  disclosed: boolean;
  plan: '' | 'discuss_together';
  day: number;
  topics: string[];
  place?: string;
  reflection?: 'care' | 'independent';
  ended_day?: number;
  sample?: boolean;
  tested?: boolean;
}

export interface RemyState {
  visits: number;
  dates: number;
  romance: boolean;
  ended: boolean;
  stockholm: number;
  syndrome: boolean;
  last_meeting_day: number;
  last_daily_day: number;
  estate_day: number;
  last_gift_type: string;
  gift_from_farm: boolean;
  gift_followup_day: number;
  date_kind: string;
  date_topic_day: number;
  last_talk_day: number;
  last_gift_day: number;
  last_date_day: number;
  last_intimacy_day: number;
  intimacy_site: string;
  pregnancy: {
    records: Record<number, RemyPregnancyConversation>;
    id: number;
    test_id: number;
    origin: string;
    location: string;
  };
}

class Remy {
  public constructor(private readonly core: typeof maplebirch) {}

  public preInit(): void {
    this.core.npc.Pregnancy.add('Remy', { canBePregnant: true, canImpregnatePlayer: true });
    this.core.npc.add(
      { nam: 'Remy' },
      {
        important: () => !!V.Romance?.remy && this.stage !== 'new',
        loveInterest: true,
        romance: [() => V.Romance?.remy?.romance === true]
      }
    );
  }

  public get state(): RemyState {
    return V.Romance.remy;
  }

  private static get ready(): boolean {
    return C.npc.Remy?.init === 1 && C.npc.Remy.state === 'active' && !V.statFreeze && !V.replayScene && V.combat !== 1 && V.stress < V.stressmax;
  }

  public static get atSchool(): boolean {
    return (
      this.ready &&
      V.location === 'riding_school' &&
      V.remySeen?.includes('riding_school') &&
      Time.dayState !== 'night' &&
      Time.hour !== V.closinghour &&
      V.exposed <= 0 &&
      !V.worn.face.type.includes('gag')
    );
  }

  public get available(): boolean {
    return !!V.Romance?.remy && Remy.atSchool;
  }

  public get captive(): boolean {
    return !!V.Romance?.remy && Remy.ready && this.core.passage.title === 'Livestock Cell Remy' && !!V.livestock && !V.worn.face.type.includes('gag');
  }

  public get confined(): boolean {
    return V.location === 'farm' && this.core.passage.title.startsWith('Livestock ');
  }

  public get hasBond(): boolean {
    return this.state.romance || this.state.ended || this.state.syndrome || this.state.visits > 0 || this.state.stockholm > 0;
  }

  public get canBond(): boolean {
    return this.captive && this.canTalk && !this.state.syndrome && this.state.stockholm >= 50 && V.livestock.obey >= 60 && C.npc.Remy.love >= 25;
  }

  public get farmConflict(): boolean {
    return V.farm_stage >= 7 && !!V.remySeen?.includes('farm');
  }

  public get inLabour(): boolean {
    const records: { carrier: string; deliveredDate: number | null; waterBreaking?: boolean }[] = V.pregnancies ?? [];
    return records.some(record => ['pc', 'Remy'].includes(record.carrier) && record.deliveredDate === null && !!record.waterBreaking);
  }

  public get canTalk(): boolean {
    return (this.available || this.captive) && !this.inLabour && this.state.last_talk_day !== Time.days;
  }

  public get giftTypes(): string[] {
    const inventory = this.core.get('Countryside')?.inventory;
    return Object.keys(setup.foodstuff ?? {}).filter(type => {
      const data = setup.foodstuff[type];
      return (data.category === 'dish' || data.category === 'fruit') && (inventory?.balance(type).spare ?? V.foodstuff?.[type]?.amount ?? 0) > 0;
    });
  }

  public get canGift(): boolean {
    return (
      this.available &&
      !this.inLabour &&
      !window.pcAreArmsBound('both') &&
      this.state.last_gift_day !== Time.days &&
      !V.daily?.giftedFood?.Remy &&
      this.giftTypes.length > 0 &&
      Time.hour * 60 + Time.minute + 5 < V.closinghour * 60
    );
  }

  public preference(type: string): 'favourite' | 'spicy' | 'sour' | 'alcohol' | 'drink' | 'ordinary' {
    if (type === 'scone') return 'favourite';
    if (setup.foodstuff[type]?.food?.tags?.includes('alcohol')) return 'alcohol';
    if (setup.foodstuff[type]?.food?.tags?.includes('spicy')) return 'spicy';
    if (type === 'lemon' || type === 'blood_lemon') return 'sour';
    return setup.foodstuff[type]?.food?.tags?.includes('drink') ? 'drink' : 'ordinary';
  }

  public ownHarvest(type: string): boolean {
    const orchard = this.core.get('Countryside')?.orchard;
    return !!orchard?.state.unlocked.farm && orchard.state.farm.some(tree => tree?.species === type && tree.harvests > 0);
  }

  public giveFood(type: string, fromFarm = false): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Remy Gift' || !this.canGift || !this.giftTypes.includes(type) || (fromFarm && !this.ownHarvest(type))) return false;
    this.state.last_gift_day = Time.days;
    this.state.last_meeting_day = Time.days;
    this.state.last_gift_type = type;
    this.state.gift_from_farm = fromFarm;
    V.gift = type;
    V.daily.giftedFood ??= {};
    this.core.SugarCube.Wikifier.wikifyEval('<<give_gift "Remy">>');
    return true;
  }

  public finishGift(): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Remy Gift' || !this.available || this.state.last_gift_day !== Time.days || this.state.gift_followup_day === Time.days) return false;
    this.state.gift_followup_day = Time.days;
    return true;
  }

  public get stage(): 'new' | 'familiar' | 'courting' | 'partner' | 'close' | 'former' {
    if (this.state.romance) return C.npc.Remy.love >= 50 && this.state.dates >= 5 ? 'close' : 'partner';
    if (this.state.ended) return 'former';
    if (this.state.dates >= 2 && C.npc.Remy.love >= 30) return 'courting';
    return this.state.visits >= 3 ? 'familiar' : 'new';
  }

  public get daysAway(): number {
    const last = Math.max(this.state.last_meeting_day, this.state.last_talk_day, this.state.last_gift_day, this.state.last_date_day);
    return last < 0 ? 0 : Time.days - last;
  }

  public get pregnancyTopic(): 'pc' | 'Remy' | 'children' | null {
    const records: { pregnancyId: number; carrier: string; deliveredDate: number | null }[] = V.pregnancies ?? [];
    const discussed = records.filter(record => this.state.pregnancy.records[record.pregnancyId]?.disclosed && record.carrier !== 'cleared');
    const active = discussed.find(record => record.deliveredDate === null);
    if (active?.carrier === 'pc' || active?.carrier === 'Remy') return active.carrier;
    return discussed.some(record => record.deliveredDate !== null) ? 'children' : null;
  }

  public get canDaily(): boolean {
    return this.available && !this.inLabour && this.state.visits >= 3 && this.state.last_daily_day !== Time.days && Time.hour * 60 + Time.minute + 15 < V.closinghour * 60;
  }

  public daily(action: 'rest' | 'tack' | 'rota' | 'relationship'): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Remy Daily' || !this.canDaily || !['rest', 'tack', 'rota', 'relationship'].includes(action)) return false;
    if (action === 'tack' && window.pcAreArmsBound('both')) return false;
    if (action === 'relationship' && !this.state.romance && !this.state.ended) return false;
    this.state.last_daily_day = Time.days;
    this.state.last_meeting_day = Time.days;
    return true;
  }

  public get dateOptions(): ('walk' | 'tea' | 'picnic')[] {
    const options: ('walk' | 'tea' | 'picnic')[] = ['tea'];
    if (!['rain', 'snow'].includes(Weather.precipitation) && Time.season !== 'winter') options.push('walk');
    if (options.includes('walk') && this.state.romance && this.state.dates >= 2) options.push('picnic');
    return options;
  }

  public startDate(kind: 'walk' | 'tea' | 'picnic'): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Remy Dates' || !this.canDate || !this.dateOptions.includes(kind)) return false;
    this.state.date_kind = kind;
    return true;
  }

  public dateTopic(): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Remy Date' || !this.available || this.state.last_date_day !== Time.days || this.state.date_topic_day === Time.days) return false;
    this.state.date_topic_day = Time.days;
    return true;
  }

  public get canDate(): boolean {
    return (
      this.available && !this.inLabour && !window.pcAreArmsBound('both') && this.state.visits >= 3 && C.npc.Remy.love >= 20 && this.state.last_date_day !== Time.days && Time.hour + 1 < V.closinghour
    );
  }

  public get canCourt(): boolean {
    return this.available && !this.inLabour && !window.pcAreArmsBound('both') && !this.state.romance && this.state.visits >= 5 && this.state.dates >= 2 && C.npc.Remy.love >= 30;
  }

  /** 单独相处里留出的那段空档。只在当天的约会场景内出现，另需交往确认与足够的相处次数。 */
  public get canIntimate(): boolean {
    return (
      this.available &&
      !this.inLabour &&
      !window.pcAreArmsBound('both') &&
      this.state.romance &&
      this.state.dates >= 3 &&
      C.npc.Remy.love >= 40 &&
      C.npc.Remy.lust >= 40 &&
      this.state.last_date_day === Time.days &&
      this.state.last_intimacy_day !== Time.days &&
      Time.hour + 1 < V.closinghour
    );
  }

  /** 场景地点跟随本次单独相处：室内是办公室，室外是围栏后的马厩一侧。 */
  public startIntimacy(): boolean {
    if (this.core.passage.title !== 'Deadwood Reblooms Remy Date' || !this.canIntimate) return false;
    this.state.last_intimacy_day = Time.days;
    this.state.intimacy_site = this.state.date_kind;
    return true;
  }

  public get canFarmIntimacy(): boolean {
    return this.captive && !this.inLabour && !window.pcAreArmsBound('both') && this.state.last_intimacy_day !== Time.days && (V.livestock?.obey ?? 0) >= 40 && C.npc.Remy.lust >= 40;
  }

  public startFarmIntimacy(): boolean {
    if (this.core.passage.title !== 'Livestock Cell Remy' || !this.canFarmIntimacy) return false;
    this.state.last_intimacy_day = Time.days;
    this.state.intimacy_site = 'barn';
    return true;
  }

  public act(action: 'talk' | 'confront' | 'date' | 'romance' | 'break'): boolean {
    const passage = this.core.passage.title;
    if (action === 'break') {
      if ((!this.available || passage !== 'Deadwood Reblooms Remy Conversation') && !this.captive) return false;
      if (!this.state.romance) return false;
      this.core.SugarCube.Wikifier.wikifyEval('<<loveInterestRemove "Remy">>');
      this.state.romance = false;
      this.state.estate_day = -1;
      this.state.ended = true;
      this.state.syndrome = false;
      this.state.stockholm = 0;
      return true;
    }
    if (!this.available) return false;
    if (action === 'talk' || action === 'confront') {
      if (!['Deadwood Reblooms Remy Talk', 'Deadwood Reblooms Remy Business'].includes(passage) || !this.canTalk) return false;
      this.state.last_talk_day = Time.days;
      this.state.last_meeting_day = Time.days;
      if (action === 'talk') this.state.visits++;
    } else if (action === 'date') {
      if (passage !== 'Deadwood Reblooms Remy Date' || !this.canDate) return false;
      this.state.last_date_day = Time.days;
      this.state.dates++;
      this.state.last_meeting_day = Time.days;
    } else if (action === 'romance') {
      if (passage !== 'Deadwood Reblooms Remy Promise' || !this.canCourt) return false;
      this.state.romance = true;
      this.state.ended = false;
      return true;
    } else return false;
    return true;
  }
}

export default Remy;
