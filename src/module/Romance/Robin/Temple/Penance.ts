import type RobinTemple from '../Temple';

/** 沿用原版共同净化机制，回合状态由模块独立保存。 */
export interface PenanceState {
  joint: boolean;
  started: boolean;
  /** 净化经历与支持跨休息保存，只在结束时结算持续创伤。 */
  robin_trauma: number;
  robin_comfort: number;
  timer: number;
  repeats: number;
  phase: number;
  action: '' | 'Player' | 'Robin' | 'Sydney' | 'Vibrate';
  result: 'active' | 'rest' | 'passed' | 'hospital';
  /** 记录本轮失败原因，供原版同款文本分流。 */
  cause: '' | 'pain' | 'arousal' | 'partnerPain' | 'partnerArousal' | 'hospital' | 'passed';
  /** 由哪一位同伴触发同伴类失败，供三名参与者时的文本选用。 */
  cause_target: 'Robin' | 'Sydney' | '';
  choice: 'hold' | 'belt' | 'hit' | 'plead' | 'touch' | 'close';
  target: 'Robin' | 'Sydney' | 'both';
  partners: Partial<Record<'Robin' | 'Sydney', { pain: number; arousal: number; hold: number; belt: number; hit: number; plead: number; touch: number }>>;
}

export default class Penance {
  public constructor(private readonly temple: RobinTemple) {}

  /** 任一月检日历到期时共同检查。缺席时保留两个计时器。 */
  public get pending(): boolean {
    const state = V.Romance.robin.temple;
    return (
      !!state &&
      (this.temple.publicPromise === 'Robin' || state.dual_promise) &&
      (state.punish?.result === 'active' || state.chastity_timer <= 0 || V.temple_chastity_timer <= 0 || !state.monthly_checked) &&
      V.temple_rank !== undefined &&
      V.temple_rank !== 'prospective' &&
      V.exposed <= 0
    );
  }

  public get due(): boolean {
    if (!this.pending || (V.Romance.robin.temple.dual_promise && V.daily?.sydney?.punish === 1)) return false;
    return V.Romance.robin.temple.punish?.result === 'active' ? this.temple.robin.available && C.npc.Robin.state === 'active' : this.temple.available;
  }

  public reset(): void {
    const state = V.Romance.robin?.temple;
    if (!state || (this.temple.publicPromise !== 'Robin' && !state.dual_promise) || V.replayScene || V.statFreeze || V.frozenValues) return;
    state.chastity_timer = V.temple_chastity_timer;
    state.monthly_checked = true;
  }

  /** 沿用原版规则：拒绝、坦白和检查失败均立即进入共同净化。 */
  public start(joint = false): void {
    const state = V.Romance.robin.temple;
    if (state.punish || state.temple_promised !== 'Robin' || (joint && V.templePromised !== 'Sydney')) return;
    const partner = () => ({ pain: 2, arousal: 0, hold: 0, belt: 0, hit: 0, plead: 0, touch: 0 });
    state.punish = {
      joint,
      started: false,
      robin_trauma: 0,
      robin_comfort: 0,
      timer: 16,
      repeats: 0,
      phase: 1,
      action: '',
      result: 'active',
      cause: '',
      cause_target: '',
      choice: 'close',
      target: 'Robin',
      partners: joint ? { Robin: partner(), Sydney: partner() } : { Robin: partner() }
    };
  }

  /** 沿用原版的 16/14 回合、同伴阈值 6 和十次失败结束规则。 */
  public round(): void {
    const p: PenanceState | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'active') return;
    for (const partner of Object.values(p.partners)) {
      partner.pain = Math.max(0, partner.pain);
      partner.arousal = Math.max(0, partner.arousal + 1);
    }
    p.timer--;
    if (V.stress >= V.stressmax) {
      p.result = 'hospital';
      p.cause = 'hospital';
    } else if (p.timer <= 0) {
      p.result = 'passed';
      p.cause = 'passed';
    } else if (V.pain >= 100 && V.willpowerpain === 0) {
      p.result = 'rest';
      p.cause = 'pain';
      p.repeats++;
    } else if (V.arousal >= V.arousalmax) {
      p.result = 'rest';
      p.cause = 'arousal';
      p.repeats++;
    } else {
      const names = ['Robin', 'Sydney'] as const;
      const painTarget = names.find(name => (p.partners[name]?.pain ?? -1) >= 6);
      const arousalTarget = names.find(name => (p.partners[name]?.arousal ?? -1) >= 6);
      const target = painTarget ?? arousalTarget;
      if (target) {
        p.result = 'rest';
        p.cause = painTarget ? 'partnerPain' : 'partnerArousal';
        p.cause_target = target;
        p.repeats++;
      } else {
        // 按本轮参与者抽取动作，三人净化时包含悉尼。
        const actions: PenanceState['action'][] = ['Player', 'Robin', ...(p.joint ? ['Sydney' as const] : []), 'Vibrate'];
        p.action = p.action === '' ? 'Player' : actions[random(1, actions.length) - 1];
      }
    }
  }

  /** 选择只影响当前净化的参与者，PC 数值效果由原版宏在链接内执行。 */
  public choose(choice: PenanceState['choice'], target: PenanceState['target'] = 'both'): boolean {
    const p: PenanceState | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'active') return false;
    const names = target === 'both' ? (Object.keys(p.partners) as ('Robin' | 'Sydney')[]) : [target];
    const partners = names.flatMap(name => (p.partners[name] ? [p.partners[name]] : []));
    if (partners.length !== names.length) return false;
    const limit = choice === 'hit' || choice === 'plead' ? 4 : 5;
    if (choice !== 'close' && partners.some(npc => npc[choice] >= limit)) return false;
    if (choice === 'hit' && !names.includes(p.action as 'Robin' | 'Sydney')) return false;
    if (choice === 'plead' && p.action !== 'Player') return false;
    if (choice === 'touch' && partners.some(npc => npc.touch > 0 && !hasSexStat('promiscuity', npc.touch + 1))) return false;
    p.choice = choice;
    p.target = target;
    if (names.includes('Robin') && (choice === 'hold' || choice === 'hit')) p.robin_comfort = Math.min(6, (p.robin_comfort ?? 0) + 1);
    for (const npc of partners) {
      if (choice !== 'close') npc[choice]++;
      if (choice === 'hold') npc.pain--;
      else if (choice === 'belt') npc.arousal -= 2;
      else if (choice === 'touch') npc.pain -= 4;
      // 原版先将行动后的负数归零，再判断下一次鞭打是否有人代受。
      npc.pain = Math.max(0, npc.pain);
      npc.arousal = Math.max(0, npc.arousal);
    }
    return true;
  }

  /** 沿用原版互相挡鞭的条件，罗宾与悉尼分别结算。 */
  public attack(): string {
    const p: PenanceState | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'active') return '';
    if (p.action === 'Player') {
      const defenders = Object.entries(p.partners).filter(([, npc]) => npc.pain <= 3 && (V.pain >= 50 || npc.arousal >= 4));
      if (defenders.length) {
        for (const [, npc] of defenders) {
          npc.pain += 2;
          npc.arousal--;
        }
        if (defenders.some(([name]) => name === 'Robin')) p.robin_trauma = Math.min(20, (p.robin_trauma ?? 16) + 1);
        return defenders.map(([name]) => name).join(',');
      }
      return 'Player';
    }
    if (p.action === 'Vibrate') {
      for (const npc of Object.values(p.partners)) npc.arousal++;
      return 'Vibrate';
    }
    if (p.action === 'Robin' || p.action === 'Sydney') {
      if (p.choice === 'hit') return 'blocked';
      const npc = p.partners[p.action];
      if (npc) {
        npc.pain += 2;
        npc.arousal--;
        if (p.action === 'Robin') p.robin_trauma = Math.min(20, (p.robin_trauma ?? 16) + 1);
      }
      return p.action;
    }
    return '';
  }

  /** 沿用原版重试规则：休息后恢复 14 回合，累计十次失败则结束净化。 */
  public rest(): void {
    const p: PenanceState | null = V.Romance.robin.temple.punish;
    if (!p || p.result !== 'rest') return;
    for (const npc of Object.values(p.partners)) {
      // 原版先减去恢复值，下一回合增加情欲后才归零，不能在休息时提前截断。
      npc.pain -= 4;
      npc.arousal -= 4;
      npc.hold = npc.belt = npc.hit = npc.plead = npc.touch = 0;
    }
    p.timer = 14;
    p.result = p.repeats >= 10 ? 'passed' : 'active';
    p.cause = p.result === 'passed' ? 'passed' : '';
    p.cause_target = '';
  }

  /** 正常结束和送医均只结算一次创伤，未完成的净化保留存档进度。 */
  public finish(): boolean {
    const state = V.Romance.robin.temple;
    const p: PenanceState | null = state.punish;
    if (!p || (p.result !== 'passed' && p.result !== 'hospital')) return false;
    // 支持沿用原版安慰的恢复倍率，净增交给 npcincr 限幅，避免先到顶再减而反降。
    const trauma = Math.clamp(p.robin_trauma ?? (p.started ? 16 : 0), 0, 20);
    const comfort = -Math.round(-Math.clamp(p.robin_comfort ?? 0, 0, 6) * (V.robin.traumaHealMultiplier || 1));
    if (trauma > 0) {
      this.temple.core.SugarCube.Wikifier.wikifyEval(`<<npcincr Robin trauma ${Math.max(0, trauma - comfort)}>>`);
      C.npc.Robin.comforted = 0;
    }
    delete V.templetest;
    V.player.virginity.temple = true;
    C.npc.Robin.virginity.temple = true;
    if (p.joint) {
      C.npc.Sydney.virginity.temple = true;
      V.daily.sydney.punish = 1;
    }
    state.punish = null;
    return true;
  }
}
