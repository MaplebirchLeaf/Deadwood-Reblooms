import Coins from './Undead/Coins';

export interface HarbourState {
  mist: boolean;
  ship: false | 'liner' | 'raid' | 'harbour' | 'cave';
  voice: boolean;
  spoke: boolean;
  exchanged: boolean;
  relics: number;
  scene: string;
  event: string;
  fighting: boolean;
  captivity: {
    active: boolean;
    origin: string;
    started: number;
    supplies: number;
    watched: boolean;
    scene: string;
  };
  zephyr: {
    stage: number;
    fee: number;
    origin: string;
    memorial: string;
    claim_day: number;
  };
  raid: {
    day: number;
    stage: string;
    outcome: string;
    approach: string;
    talked: boolean;
    rested: boolean;
    needs_effects: boolean;
    victories: number;
    rescues: number;
    encounters: number;
  };
}

export default class Undead {
  public readonly coins = new Coins();

  public get active(): boolean {
    return (V.maplebirch?.transformation?.undead?.level ?? 0) > 0;
  }

  public get moonlight(): boolean {
    if (!V.outside || V.underwater || Weather.dayState !== 'night' || Weather.isOvercast || Weather.precipitation !== 'none' || Number(Weather.fog) >= 0.6) return false;
    const sky = Weather.activeRenderer;
    const blood = Weather.bloodMoon;
    if (sky.sidebarSkyDisabled || (!blood && Time.currentMoonPhase === 'new')) return false;
    return sky.orbitals[blood ? 'bloodMoon' : 'moon'].getFactor(Time.date) > 0;
  }

  public get overwhelmed(): boolean {
    return this.active ? V.stress >= V.stressmax || (pcAreArmsBound('both') && V.leftleg === 'bound' && V.rightleg === 'bound') : V.pain >= 100 && V.willpowerpain === 0;
  }

  public get fightResult(): 'won' | 'lost' | 'escaped' | undefined {
    if (V.enemyhealth <= 0) return 'won';
    if (V.alarm === 1 && V.rescue >= 1) return 'escaped';
    if (this.overwhelmed || maplebirch.combat.climax) return 'lost';
    if (V.finish === 1) return 'escaped';
  }

  // 逃生只看鬼船是否浮上海面，血月决定港湾起雾，不决定这艘船的昼夜。
  public get exits() {
    const { active, watched, supplies } = V.MoreTransformations.harbour.captivity;
    const surfaced = active && watched && Weather.dayState === 'night';
    const arms = window.pcAreArmsBound('any');
    const legs = V.leftleg === 'bound' || V.rightleg === 'bound';
    const bound = arms || legs || V.head === 'bound';
    const unbind = (arms && !V.worn.upper.type.includes('binding')) || (legs && !V.worn.feet.type.includes('shackle')) || V.head === 'bound';
    const raft = surfaced && !bound && supplies >= 3;
    return {
      surfaced,
      bound,
      unbind,
      escape_lock: surfaced && !bound && currentSkillValue('skulduggery') >= 400,
      escape_swim: raft && currentSkillValue('swimmingskill') >= 200,
      escape_row: raft && currentSkillValue('athletics') >= 200,
      zephyr: raft,
      rescue: surfaced && bound && !unbind
    };
  }

  public arousal(amount: number): number {
    return this.active && amount > 0 ? amount * 0.25 : amount;
  }

  private static skin(options: CanvasModelOptionsData): void {
    const undead = maplebirch.get('MoreTransformations')?.undead;
    if (!options.filters || !undead?.active || !undead.moonlight) return;
    // 原版侧栏使用无透明度的怨灵肤色。晒痕槽同为皮肤滤镜，不改头发或衣物配色。
    const skin = setup.colours.getSkinFilter('wraith', 0);
    for (const slot of ['body', 'tan', 'breasts', 'penis', 'swimshorts', 'swimsuitTop', 'swimsuitBottom', 'bikiniTop', 'bikiniBottom']) {
      if (options.filters[slot]) options.filters[slot] = skin;
    }
  }

  public banish(hand: 'left' | 'right'): boolean {
    const { harbour, treasure } = V.MoreTransformations;
    const target = V.NPCList?.[Number(V[`${hand}target`])];
    return (
      V.angel >= 4 &&
      V.angelBanish > 0 &&
      !V.banishDisable &&
      ((target?.per === 'deadwood_reblooms_harbour_ghost' && harbour.fighting && Time.isBloodMoon()) ||
        (target?.per === 'deadwood_reblooms_ship_undead' && harbour.raid.stage === 'fight' && V.location === 'pirate_ship' && Weather.dayState === 'night') ||
        (target?.per === 'deadwood_reblooms_coin_guard' && treasure.guardian === 'fight' && V.location === 'island')) &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      V.combat === 1 &&
      V.enemytype === 'man' &&
      V.enemyhealth > 0 &&
      V.consensual === 0 &&
      V[`${hand}arm`] === 0 &&
      V.position !== 'stalk' &&
      !(V.orgasmdown > 0) &&
      V.dissociation < 2 &&
      !(V.trance > 0 || V.panicparalysis > 0 || V.panicviolence > 0 || (V.pain >= 100 && V.willpowerpain === 0)) &&
      target?.active === 'active' &&
      target.stance !== 'defeated' &&
      (V.enemyno < 2 || target.health > 0)
    );
  }

  public apply(core: typeof maplebirch): void {
    core.char.transformation.add('undead', 'curse', {
      icon: 'undead.png',
      combat: { pre: Undead.skin },
      parts: [],
      build: 1,
      level: 1,
      update: [1],
      decay: false,
      suppress: false,
      message: {
        CN: { up: ['你的心跳停了。'], down: ['你又能感觉到心跳了。'] },
        EN: { up: ['Your heart stops.'], down: ['You feel your heart beating again.'] }
      },
      pre: Undead.skin,
      translations: { undead: { EN: 'Undead', CN: '死灵' } }
    });
    // 特写与透视使用独立模型，接入各自的 PC 皮肤层。
    core.char.use('pre', Undead.skin, name => name.startsWith('combatClose') || name.startsWith('combatXray'));

    // 按实际耗时结算诅咒代价，短时行动与整夜睡眠共用一次时间回调。
    core.dynamic.Time.add('onAfter', 'deadwood-reblooms-undead-curse', {
      cond: ({ passed }) => this.active && !!passed && !V.statFreeze && !V.replayScene && !V.frozenValues,
      action: ({ passed }) => {
        V.pain = 0;
        window.statChange.stress(passed! / 3600);
      }
    });
  }
}
