import Food from './Food';

export default class Health {
  public static get undead(): boolean {
    return maplebirch.get('MoreTransformations')?.undead.active ?? false;
  }

  public static get diet(): boolean {
    const forms = maplebirch.get('MoreTransformations');
    return !forms?.undead.active && !forms?.vampire.active;
  }

  public static get symptom() {
    return V.Resolve.chill >= 6 ? 'fever' : V.Resolve.chill >= 3 ? 'cold' : '';
  }

  public static get weight() {
    return V.Resolve.weight >= 1500 ? 2 : V.Resolve.weight >= 600 ? 1 : 0;
  }

  public static get nourished() {
    const r = V.Resolve;
    return r.satiety > 800 && r.hydration > 800 && !r.stomach && r.deficit < 600 && !this.symptom;
  }

  public static get ailments() {
    const { deficit, stomach, dehydration, strain } = V.Resolve;
    const states = [];
    if (this.symptom) states.push(this.symptom);
    if (this.diet) {
      if (dehydration >= 120) states.push('headache');
      if (deficit >= 600) states.push(deficit >= 1500 ? 'malnutrition' : 'weak');
      if (stomach > 7200) states.push('indigestion');
    }
    if (strain >= 10800) states.push('sore');
    return states;
  }

  public static get conditions() {
    const states = this.ailments;
    if (this.diet && this.weight) states.push(this.weight === 2 ? 'obese' : 'heavy');
    return states;
  }

  public static get effects() {
    const states = this.conditions;
    if (!this.diet) return states;
    const { satiety, hydration, stomach, deficit, dehydration, warm_until } = V.Resolve;
    if (this.nourished) states.unshift('nourished');
    if (!satiety && deficit < 600) states.push('hungry');
    if (!hydration && dehydration < 120) states.push('thirsty');
    if (stomach && stomach <= 7200) states.push('bloated');
    if (warm_until > Time.date.timeStamp && satiety >= 300 && hydration >= 300 && !stomach && deficit < 600 && !this.symptom) states.push('warmup');
    return states;
  }

  public static care(ailments: string[]) {
    const r = V.Resolve;
    if (!V.worn.face.type.includes('gag')) {
      if (!r.stomach && r.satiety < 250 && (ailments.includes('malnutrition') || ailments.includes('weak'))) return 'porridge';
      if (ailments.includes('headache')) return 'water';
    }
    return ailments.find(key => ['fever', 'cold', 'indigestion', 'sore'].includes(key));
  }

  public static treat() {
    // 候诊、留观和日志进食都可能改变症状，只处理此时仍在的病症。
    const care = this.care(this.ailments);
    if (care === 'fever' || care === 'cold') V.Resolve.chill = 1;
    if (care === 'indigestion') V.Resolve.stomach = 3600;
    if (care === 'sore') V.Resolve.strain = 5400;
    return care ?? 0;
  }

  // 按 0.01 的精度找出发病或退烧的时刻，避免整小时多算耗水或疲劳。
  private static boundary(from: number, rate: number): number {
    const value = Math.round(V.Resolve.chill * 100);
    const ticks = rate > 0 ? (value < 300 ? 300 : 600) - value : value - (value >= 600 ? 599 : 299);
    if (!rate || ticks <= 0) return Infinity;
    const interval = 36 / Math.abs(rate);
    return (Math.floor(from / interval) + ticks) * interval;
  }

  public static advance(from: number, to: number, activity: number, restricted = false): void {
    const r = V.Resolve;
    const { state, wetness } = Weather.BodyTemperature;
    const cold = state === 'cold' || (state === 'chilly' && wetness >= 0.5);
    const warm = state !== 'cold' && state !== 'chilly';
    const sleep = activity === 0;
    const forms = maplebirch.get('MoreTransformations');
    const undead = forms?.undead.active;
    // 睡眠等长动作可跨过感染期。转化前照常结算，转化后仅死灵继续消耗饱腹和饮水。
    const until = undead ? from : forms?.vampire.active ? forms.vampire.since : to;
    const exercise = restricted ? 0 : activity >= 0.7 ? 1.5 : activity >= 0.5 ? 1 : activity > 0.2 ? 0.5 : 0;
    const strain = exercise > 1 ? 2 : exercise || (sleep ? -2 : -0.5);
    // 体感已计入气温、水温、衣物和淋湿程度。炎热只额外耗水，原版自行处理高温疲劳。
    const heat = state === 'hot' ? 15 + 12 * exercise : state === 'warm' ? 6 * exercise : 0;
    const food = sleep ? 12 : 52.5 + (cold ? 36 : 24) * exercise;
    const water = (sleep ? 12 : 60 + 36 * exercise) + heat;
    let fatigue = 0;
    let recovery = 0;

    // 按绝对时间取百分位差额，分多次走完同一段路不会多扣。
    while (from < to) {
      const symptom = this.symptom;
      const relief = symptom ? (sleep ? 0.5 : 0.25) : sleep ? 2 : 1;
      const rate = cold && !restricted ? 1 : warm && r.chill ? -relief : 0;
      const diet = from < until;
      const end = Math.min(to, diet ? until : to, (Math.floor(from / 3600) + 1) * 3600, r.stomach ? from + r.stomach : to, this.boundary(from, rate));
      const spent = (rate: number) => (Math.floor((end * rate) / 36) - Math.floor((from * rate) / 36)) / 100;
      const hours = (end - from) / 3600;
      const fever = symptom === 'fever';
      if (!restricted && !sleep) {
        fatigue += spent((fever ? 10 : symptom ? 3 : 0) + (diet ? this.weight * exercise * 15 : 0));
        if (exercise) fatigue += 15 * Math.clamp(hours - (10800 - r.strain) / strain / 3600, 0, hours);
      }
      // 金币洞窟和海岛也消耗饱腹与饮水。耗尽后不积累饥饿或脱水，解咒时不补扣。
      if (undead) {
        Food.adjust(-spent(food), -spent(water));
      } else if (diet && !restricted) {
        const thirst = water + (fever ? 10 : 0);
        const used = spent(food);
        const lost = spent(thirst);
        const missing = Math.max(0, used - r.satiety);
        const dry = Math.max(0, lost - r.hydration);
        if (this.nourished) {
          const duration = Math.min(hours, (r.satiety - 800) / food, (r.hydration - 800) / thirst);
          recovery += duration * (sleep ? 10 : 6 + 6 * Math.min(exercise, 1));
        }
        if (!sleep) {
          fatigue += (10 * missing) / food + (15 * dry) / thirst;
          fatigue += 10 * (r.dehydration >= 120 ? hours : Math.max(0, r.dehydration + dry - 120) / thirst);
          fatigue += 10 * Math.clamp((r.stomach - 7200) / 3600, 0, hours);
          for (const threshold of [600, 1500]) {
            const duration = r.deficit >= threshold ? hours : Math.max(0, r.deficit + missing - threshold) / food;
            fatigue += duration * (exercise ? 18 : 8);
          }
        }
        if (dry) r.dehydration = Math.min(300, Math.round((r.dehydration + dry) * 100) / 100);
        r.deficit = Math.min(2000, Math.round((r.deficit + missing) * 100) / 100);
        Food.adjust(-used, -lost);
      }
      r.strain = Math.clamp(r.strain + strain * (end - from), 0, 21600);
      r.stomach = Math.max(0, r.stomach - (end - from));
      if (rate) r.chill = Math.clamp(Math.round((r.chill + Math.sign(rate) * spent(Math.abs(rate))) * 100) / 100, 0, 8);
      from = end;
      if (end % TimeConstants.secondsPerDay === 0) {
        // 清醒 16 小时、睡眠 8 小时消耗 936。三餐即使有一顿烤肉，合计 1315 也在日常范围内。
        const change = diet ? Math.clamp((r.excess - 400) / 2, restricted ? 0 : -75, 125) : 0;
        r.weight = Math.clamp(Math.round((r.weight + change) * 100) / 100, 0, 2000);
        r.excess = 0;
      }
    }
    if (sleep || r.strain >= 7200 || r.warm_until <= to) r.warm_until = 0;
    if (exercise && r.strain >= 900 && r.strain < 7200) r.warm_until = to + 3600;
    // 原版只有疲劳增加时才计入厚衣、高跟鞋与高温修正。
    if (fatigue) window.statChange.tiredness(fatigue, 'pass');
    if (recovery && V.tiredness > 0) window.statChange.tiredness(-Math.min(recovery, V.tiredness), 'pass');
  }
}
