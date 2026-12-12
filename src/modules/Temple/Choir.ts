class Choir {
  public get modifier(): number {
    let value = V.harpy >= 3 ? 120 : 100;
    if (V.angel >= 4) value = Math.floor((value * 115) / 100);
    if (V.fallenangel >= 2) value = Math.floor(value * 0.9);
    if (V.demon >= 4) value = Math.floor(value * 0.9);
    if (V.tiredness >= C.tiredness.max / 2) value = Math.floor(value * 0.9);
    if (V.drunk > 0) value = Math.floor(value * 0.9);
    return value;
  }

  public get singing(): number {
    return Math.floor((V.Temple.choir.singing * this.modifier) / 100);
  }

  public get member(): boolean {
    return ['initiate', 'monk', 'priest'].includes(V.temple_rank) && V.exposed <= 0 && C.npc.Jordan.init === 1;
  }

  public audition(minutes = 0): boolean {
    const end = new DateTime(Time.date).addMinutes(minutes);
    return (
      this.member &&
      !V.Temple.choir.joined &&
      V.daily.jordanMissing !== 1 &&
      !V.worn.face.type.includes('gag') &&
      !['night', 'dusk'].includes(Time.dayState) &&
      !['night', 'dusk'].includes(end.dayState) &&
      !(Time.weekDay === 1 && Time.hour < 13 && end.hour >= 11)
    );
  }

  private get canSing(): boolean {
    return this.member && V.Temple.choir.joined && !V.frozenValues && !V.worn.face.type.includes('gag');
  }

  public get prepared(): boolean {
    const day = V.Temple.choir.practice_day;
    const age = Time.days - day;
    return day >= 0 && age >= 0 && age <= 2;
  }

  /** 唱诗班和私下合练共用每天一次的练习，宿舍不受公开排练时间限制。 */
  public get rehearsal(): boolean {
    return this.canSing && V.Temple.choir.practice_day !== Time.days && !(Time.weekDay === 1 && Time.hour >= 11 && Time.hour < 13);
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
    return (
      this.canSing &&
      V.Temple.choir.service_day !== Time.days &&
      V.daily.massAttended !== 1 &&
      Time.weekDay === 1 &&
      Time.hour >= 11 &&
      Time.hour < 13 &&
      !V.eventforced &&
      V.stress < V.stressmax &&
      !window.isPregnancyEnding()
    );
  }

  public begin(mass: string): boolean {
    if (!this.service || V.passage !== 'Temple' || V.location !== 'temple' || V.combat || V.possessed || V.nextPassage || V.nextPassageCheck || V.replayScene || V.statFreeze) return false;
    V.Temple.choir.service_day = Time.days;
    V.daily.massAttended = 1;
    V.Temple.choir.shift = { mass, round: 0, score: 0, result: '', bonus: 0, done: false };
    return true;
  }

  public get active(): boolean {
    return (
      this.canSing &&
      V.location === 'temple' &&
      V.Temple.choir.service_day === Time.days &&
      !V.combat &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      !V.eventforced &&
      !V.replayScene &&
      !V.statFreeze &&
      V.stress < V.stressmax &&
      !window.isPregnancyEnding() &&
      Boolean(V.Temple.choir.shift && !V.Temple.choir.shift.done)
    );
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
    if (maplebirch.get('Romance')?.robin?.temple?.choirMassActive) {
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
