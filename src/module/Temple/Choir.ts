export interface TempleChoirState {
  joined: boolean;
  singing: number;
  practice_day: number;
  lead: boolean;
  services: number;
  practices: number;
  exercise: string;
  bonus: number;
  performance_day: number;
  performance: {
    venue: 'pub' | 'park' | 'banquet';
    source: string;
    day?: number;
    banquet_day: number;
    round: number;
    score: number;
    attention: number;
    last: 'clear' | 'unsteady' | 'lost' | 'interrupted' | 'dusk' | '';
    tips: number;
    done: boolean;
  } | null;
  shift: {
    mass: string;
    round: number;
    score: number;
    result: string;
    bonus: number;
    done: boolean;
    robin_steadied?: boolean;
    robin_effect?: 'steady' | 'duet' | '';
  } | null;
}

class Choir {
  /** 数值检定与统计页使用相同的顺序，逐项取整。 */
  public modifier(types?: { good: string[]; bad: string[] }): number {
    let value = 100;
    const apply = (rate: number, en: string, cn: string) => {
      value = Math.floor((value * rate) / 100);
      types?.[rate > 100 ? 'good' : 'bad'].push(lanSwitch(en, cn));
    };
    if (V.harpy >= 3) apply(120, 'Harpy', '哈比');
    if (V.angel >= 4) apply(115, 'Angel', '天使');
    if (V.fallenangel >= 2) apply(90, 'Fallen Angel', '堕天使');
    if (V.demon >= 4) apply(90, 'Demon', '恶魔');
    if (V.tiredness >= C.tiredness.max / 2) apply(90, 'tiredness', '疲劳');
    if (V.drunk > 0) apply(90, 'alcohol', '醉酒');
    return value;
  }

  public get singing(): number {
    return Math.floor((V.Temple.choir.singing * this.modifier()) / 100);
  }

  public get member(): boolean {
    return ['initiate', 'monk', 'priest'].includes(V.temple_rank) && V.exposed <= 0 && C.npc.Jordan.init === 1;
  }

  public audition(minutes = 0): boolean {
    const end = new DateTime(Time.date).addMinutes(minutes);
    return (
      this.member &&
      !V.Temple.choir.joined &&
      !V.daily.jordan.leftAfterRitualReport &&
      !V.worn.face.type.includes('gag') &&
      !['night', 'dusk'].includes(Time.dayState) &&
      !['night', 'dusk'].includes(end.dayState) &&
      !(Time.weekDay === 1 && Time.hour < 13 && end.hour >= 11)
    );
  }

  public get ready(): boolean {
    return (
      this.member &&
      V.Temple.choir.joined &&
      !V.worn.face.type.includes('gag') &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.eventforced &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      V.stress < V.stressmax &&
      !window.isPregnancyEnding()
    );
  }

  public get prepared(): boolean {
    const day = V.Temple.choir.practice_day;
    const age = Time.days - day;
    return day >= 0 && age >= 0 && age <= 2;
  }

  /** 唱诗班和私下合练共用每天一次的练习，宿舍不受公开排练时间限制。 */
  public get rehearsal(): boolean {
    return this.ready && V.Temple.choir.practice_day !== Time.days && !(Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13);
  }

  public get practice(): boolean {
    const end = Time.hour * 60 + Time.minute + 30;
    return this.rehearsal && Time.hour >= 9 && end <= 18 * 60 && !(Time.weekDay === 1 && Time.hour < 11 && end > 11 * 60);
  }

  public rehearse(exercise: string): void {
    const choir = V.Temple.choir;
    choir.practice_day = Time.days;
    choir.exercise = exercise;
    choir.practices++;
  }

  public get service(): boolean {
    return this.ready && !V.daily.massAttended && Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13;
  }

  public begin(mass: string): boolean {
    if (!this.service || V.passage !== 'Temple' || V.location !== 'temple') return false;
    V.daily.massAttended = true;
    V.Temple.choir.shift = { mass, round: 0, score: 0, result: '', bonus: 0, done: false };
    return true;
  }

  public get active(): boolean {
    return this.ready && V.location === 'temple' && !!V.daily.massAttended && V.Temple.choir.shift?.done === false;
  }

  /** 耗时与中断复核由 Twee 完成，旧段落不能再次提交或消耗随机数。 */
  public sing(style: 'follow' | 'harmony' | 'lead', round: number): boolean {
    const state = V.Temple.choir;
    const shift = state.shift;
    if (!this.active || !shift || shift.round !== round || shift.round >= 3 || !['follow', 'harmony', 'lead'].includes(style) || (style === 'lead' && !state.lead)) return false;
    const threshold = style === 'lead' ? 700 : style === 'harmony' ? 400 : 100;
    const prepared = this.prepared;
    let value = this.singing + (prepared ? 100 : 0);
    // 音准用于答唱的高句，合唱用于收尾或失误后跟回声部，不叠加两份加成。
    if (
      prepared &&
      ((state.exercise === 'pitch' && round === 1 && style !== 'follow') ||
        (state.exercise === 'choir' && round > 0 && style !== 'lead' && (round === 2 || ['unsteady', 'lost'].includes(shift.result))))
    )
      value += 100;
    value += random(-100, 100);
    shift.result = value >= threshold ? 'clear' : value >= threshold - 200 ? 'unsteady' : 'lost';
    shift.robin_effect = '';
    if (maplebirch.get('Romance')?.robin?.temple?.choir.mass) {
      if (shift.result === 'unsteady' && !shift.robin_steadied) {
        shift.result = 'clear';
        shift.robin_steadied = true;
        shift.robin_effect = 'steady';
      } else if (shift.result === 'clear' && (style === 'harmony' || style === 'lead')) {
        shift.score += 1;
        shift.robin_effect = 'duet';
      }
    }
    shift.score += shift.result === 'clear' ? (style === 'lead' ? 3 : 2) : shift.result === 'unsteady' ? 1 : 0;
    shift.round++;
    state.singing = Math.min(1000, state.singing + (style === 'follow' ? 6 : 10));
    return true;
  }

  public finish(): boolean {
    const state = V.Temple.choir;
    const shift = state.shift;
    if (!this.active || !shift || shift.round !== 3) return false;
    shift.done = true;
    // 完整值班保底 £70，每分增加 £20，领唱的九分表现也计入津贴。
    shift.bonus = 7000 + Math.min(9, shift.score) * 2000;
    state.bonus += shift.bonus;
    state.services++;
    if (state.services >= 3 && state.practices >= 3 && state.singing >= 600 && shift.score >= 5) state.lead = true;
    return true;
  }
}

export default Choir;
