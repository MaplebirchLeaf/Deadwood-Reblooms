import Invitations from '@/module/DeadwoodReblooms/Invitations';
import type Temple from '../Temple';
import type { TempleGuest } from './Duties';

type Origin = 'kiln' | 'ritual' | 'breach' | 'night_raven';
type Visit = 'Truck' | 'Seal' | 'Harper' | 'Wraith' | 'Echo' | 'Raven' | 'Squares' | 'Incense' | 'Pump' | 'Laundry' | 'Double' | 'Fissure';
type Escape = 'cultLock' | 'cultDig' | 'cultFreight' | 'cultTransfer' | 'cultRescue' | 'cultDeception' | 'cultWraith';

export interface CaptivityState {
  origin: Origin | '';
  started: number;
  bell: number;
  moon: number;
  stage: number;
  mask: number;
  obey: number;
  incense: number;
  lucidity: number;
  suspicion: number;
  strikes: number;
  restraint: string;
  wire: boolean;
  dig: number;
  lock: number;
  watch: number;
  wall: boolean;
  records: boolean;
  seal: boolean;
  night: Visit | '';
  visits: Visit[];
  rescue_at: number;
  signal: boolean;
  companion: TempleGuest | '';
  fear: number;
  clarity: number;
  spoke: boolean;
  plea: '' | 'betrayed' | 'covered' | 'recanted';
  penalty: string;
  vent: boolean;
  lookout: boolean;
  parting: '' | 'together' | 'first' | 'left';
  spear: number;
  route: Escape | '';
  outcome: string;
  days: number;
  seen: string[];
}

const hour = 3600;
const day = 24 * hour;

function nextBell(time: number): number {
  const date = new DateTime(time);
  const next = [6, 12, 18, 22].find(h => h > date.hour) ?? 30;
  return date.midnight.addHours(next).timeStamp;
}

export default class Captivity {
  public constructor(private readonly temple: Temple) {}

  public start(origin: Origin, companion: TempleGuest | null, alerted: boolean): void {
    const { spear: stored } = V.Temple.captivity;
    V.Temple.captivity = clone(this.temple.defaults.state.captivity);
    const cell = V.Temple.captivity;
    const raven = origin === 'night_raven';
    cell.spear = stored;
    cell.origin = origin;
    cell.started = Time.date.timeStamp;
    cell.bell = nextBell(cell.started);
    // 每月最后一晚九点。至少留出试音、划名各一晚，叛逃者已被试过音。
    let moon = new DateTime(Time.year, Time.month, Time.date.lastDayOfMonth, 21);
    if (moon.timeStamp - cell.started < (raven ? day : 2 * day)) {
      const next = moon.addDays(1);
      moon = new DateTime(next.year, next.month, next.lastDayOfMonth, 21);
    }
    cell.moon = moon.timeStamp;
    if (alerted) cell.rescue_at = cell.started + 3 * day;
    cell.companion = companion ?? '';
    if (raven) Object.assign(cell, { stage: 1, mask: 2, suspicion: 45, lucidity: 65 });
    if (companion === 'Robin') cell.fear = Math.min(70, C.npc.Robin.trauma);
    const spear = this.temple.virgo.spear;
    const hand = spear.hand;
    if (hand) {
      cell.spear = V.worn[hand === 'right' ? 'handheld' : 'handheld_left'].integrity;
      spear.return();
    }
    for (const slot of ['handheld', 'handheld_left'] as const) {
      const item = V.worn[slot];
      if (item?.index && !item.cursed) maplebirch.SugarCube.Wikifier.wikifyEval(`<<generalUndress "wardrobe" "${slot}">>`);
    }
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-kiln-robe>><<badEndTracking 'Auriga Cult' { reason: 'cult_${origin}' }>>`);
    this.wear();
  }

  public get warded(): boolean {
    return this.temple.virgo.sealed || this.temple.virgo.steadfast || this.temple.duties.exorcism.trained || !!maplebirch.get('Breakthroughs')?.trinity.active;
  }

  public get days(): number {
    return Math.floor((Time.date.timeStamp - V.Temple.captivity.started) / day);
  }

  public get remaining(): number {
    const { bell, moon } = V.Temple.captivity;
    return Math.max(0, Math.ceil((Math.min(bell, moon) - Time.date.timeStamp) / 60));
  }

  public get canHelp(): boolean {
    const { companion, restraint, plea, fear, clarity } = V.Temple.captivity;
    return !!companion && restraint !== 'solitary' && plea !== 'betrayed' && fear < 60 && clarity >= 35;
  }

  // 只在应钟的选择结算时前进。读档、重绘不会重抽事件或跳过一班。
  public answer(): void {
    const cell = V.Temple.captivity;
    if (cell.restraint === 'solitary') return;
    const hour = new DateTime(cell.bell).hour;
    cell.bell = nextBell(cell.bell);
    if (cell.restraint !== 'fast' || hour === 6) cell.restraint = '';
    cell.spoke = false;
    if (hour !== 22) return;
    const pool: Visit[] = ['Truck', 'Seal', 'Harper'];
    if (V.Temple.necklace.returned_once) {
      const unrest = this.temple.unrest();
      if (unrest !== undefined) for (let i = 0; i < [1, 2, 5][unrest]; i++) pool.push('Wraith');
    }
    if (cell.origin === 'night_raven') pool.push('Raven');
    if (cell.lucidity <= 50) pool.push('Echo');
    const days = this.days;
    if (days >= 2 && cell.companion && cell.plea !== 'betrayed') pool.push(cell.companion === 'Robin' ? 'Squares' : 'Incense');
    if (cell.stage >= 2 || cell.lucidity <= 40) pool.push('Fissure');
    if (days >= 3) pool.push('Pump');
    if (days >= 7 && !cell.rescue_at) pool.push('Laundry');
    if (days >= 14) pool.push('Double');
    let options = pool.filter(event => !cell.visits.includes(event));
    if (!options.length) {
      options = pool.filter(event => event !== cell.visits.last());
      cell.visits = [];
    }
    cell.night = options[random(0, options.length - 1)];
    cell.visits.push(cell.night);
  }

  public solitary(raiseAlarm: boolean): void {
    const cell = V.Temple.captivity;
    if (cell.restraint !== 'solitary') return;
    cell.night = '';
    if (Time.date.timeStamp >= cell.bell) cell.bell = nextBell(cell.bell);
    if (raiseAlarm) cell.restraint = '';
    this.change(raiseAlarm ? 20 : -10, raiseAlarm ? 0 : -5);
  }

  public change(suspicion: number, lucidity = 0, obey = 0): void {
    const cell = V.Temple.captivity;
    cell.suspicion = Math.clamp(cell.suspicion + suspicion, 0, 100);
    cell.lucidity = Math.clamp(cell.lucidity + lucidity, 0, 100);
    cell.obey = Math.clamp(cell.obey + obey, 0, 100);
    this.wear();
  }

  public wear(): void {
    const { strikes, suspicion, mask, obey } = V.Temple.captivity;
    const limit = strikes >= 4 || mask >= 3 || obey >= 80 ? 20 : strikes >= 2 || mask >= 2 || obey >= 55 ? 50 : strikes || suspicion >= 60 || obey >= 30 ? 80 : 100;
    for (const slot of ['upper', 'lower'] as const) {
      const item = V.worn[slot];
      if (!item.deadwood_reblooms_kiln || item.cursed) continue;
      item.integrity = Math.min(item.integrity, limit);
      if (slot === 'upper' && item.integrity <= 50) {
        item.state_top = 'midriff';
        item.exposed = 1;
      } else if (slot === 'lower' && item.integrity <= 20) {
        item.skirt_down = 0;
        item.exposed = 2;
        item.vagina_exposed = item.anus_exposed = 1;
      }
    }
    maplebirch.SugarCube.Wikifier.wikifyEval('<<exposure>>');
  }

  public smoke(dose: number): void {
    const cell = V.Temple.captivity;
    if (maplebirch.get('MoreTransformations')?.undead.active) {
      this.change(10);
      cell.restraint = 'chain';
      return;
    }
    const warded = this.warded;
    const craving = cell.incense >= 30 && !warded;
    const strength = Math.ceil((cell.origin === 'night_raven' ? dose * 2 : dose) / (warded ? 2 : 1));
    cell.incense += strength;
    this.change(-8, -strength, strength);
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<arousal ${strength * (craving ? 120 : 80)}>><<drugs ${strength}>><<purity -2>>`);
    if (cell.companion) cell.clarity = Math.max(0, cell.clarity - dose);
  }

  public work(kind: 'lock' | 'dig'): void {
    const cell = V.Temple.captivity;
    const lock = kind === 'lock';
    const skilled = lock ? currentSkillValue('skulduggery') >= 500 : currentSkillValue('physique') >= 6000 || V.worn.hands.index > 0;
    const lookout = cell.lookout && this.canHelp;
    const gain = 20 + (skilled ? 15 : 0) + (cell.wire ? 10 : 0) + (lookout ? 10 : 0);
    cell[kind] = Math.min(100, cell[kind] + gain);
    const cover = lock && cell.watch >= 3 && (Time.hour >= 21 || Time.hour < 6);
    this.change(lookout || cover ? 5 : lock ? 20 : 25, -2);
    cell.lookout = false;
  }

  public punish(): void {
    const cell = V.Temple.captivity;
    cell.suspicion = 25;
    cell.strikes++;
    cell.restraint = ['cold', 'fast', 'blind', 'chain', 'gag', 'solitary', 'mask'][cell.strikes - 1] ?? 'scar';
    if (cell.penalty === 'pending') cell.penalty = cell.restraint;
    if (cell.restraint === 'mask') cell.mask = Math.min(3, cell.mask + 1);
    if (cell.restraint === 'scar') V.auriga_scar++;
    if (cell.companion) cell.fear = Math.min(100, cell.fear + 12);
    this.wear();
  }

  public reclaim(): void {
    if (V.Temple.captivity.spear) this.temple.virgo.spear.take();
  }

  public reunion(name: TempleGuest) {
    const cell = V.Temple.captivity;
    if (!Invitations.available(name) || (cell.origin && !cell.outcome) || V.combat || V.replayScene || V.frozenValues || V.statFreeze) return;
    const memory = this.temple.core.npc.memory(name);
    const escape = memory.recall('deadwood-reblooms:kiln');
    if (escape && memory.recall('deadwood-reblooms:kiln-reunion')?.id !== escape.id) return escape;
  }

  public finish(outcome: Escape | 'cultFarm' | 'cultResistance' | 'cultFinalSacrifice' | 'cultHospital' | 'cultInterrupted'): void {
    const cell = V.Temple.captivity;
    if (!cell.origin || cell.outcome) return;
    cell.outcome = outcome;
    maplebirch.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-kiln-return-clothes ${outcome === 'cultFarm'}>>`);
    if (cell.companion) {
      const { plea, penalty, parting } = cell;
      this.temple.core.npc.memory(cell.companion).record('deadwood-reblooms:kiln', { plea, penalty, parting, outcome }, cell.started);
    }
    if (cell.companion && cell.parting && outcome !== 'cultInterrupted') {
      const abandoned = cell.parting === 'left';
      const love = abandoned ? -8 : cell.parting === 'first' ? 3 : 2;
      const trauma = abandoned ? 15 : cell.fear >= 60 ? 8 : 3;
      maplebirch.SugarCube.Wikifier.wikifyEval(`<<npcincr ${cell.companion} love ${love}>>` + (cell.companion === 'Robin' ? `<<npcincr Robin trauma ${trauma}>>` : ''));
    }
    cell.days = this.days;
    cell.restraint = '';
    cell.night = '';
    const last = V.badEndStats.last();
    if (last?.source === 'Auriga Cult' && last.trackedEnd === undefined) {
      maplebirch.SugarCube.Wikifier.wikifyEval(`<<badEndTrackingEnd 'Auriga Cult' { reason: '${outcome}' }>>`);
    }
  }
}
