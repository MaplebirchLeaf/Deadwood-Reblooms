import type { Id } from './Raids';
import { pubCardPassages } from './PubCards';
import { DEFAULT_HOLDEM_STATE } from '../Finance/Casino/Holdem';
import { contents } from '../Equipment/Carry';
import Debug from '../DeadwoodReblooms/Debug';
import type StreetLife from '../StreetLife';

export default class StreetDebug {
  public constructor(private readonly street: StreetLife) {}

  public journal(): void {
    Debug.journal('StreetLife', {
      StreetLife: { ...this.street.defaults, stage: 'cart', reputation: 12, bounty: { id: 'collection', stage: 'search', due: Time.date.timeStamp + TimeConstants.secondsPerDay, crew: false } }
    });
  }

  private crime(job: Id, amount: number): void {
    this.street.core.SugarCube.Wikifier.wikifyEval(`<<crimeUpFlat ${amount} 'thievery'>>`);
    C.crime.logEvent(amount, 'thievery', 'deadwood-reblooms:' + job);
  }

  public prepare(id: string): string {
    Debug.stop();
    Debug.isolate(
      'StreetLife',
      /^(Deadwood Reblooms Street .*|Deadwood Reblooms (Smuggler Pub (?:Holdem|Blackjack)|Financial Centre|Finance (?:Casino|Holdem|Three Card|Blackjack(?: Rules)?)|Casino .*|Transport .*)|School Library|Tailor Shop|Park|Museum|Shopping Centre|Arcade|Town Hall( Wait)?|Hospital Foyer|Police (Station|Turn|Cell|(?:Community|Pillory|Prison) .*)|(?:Pillory|Prison)(?: .*)?|Pub( .*)?|Smuggler Pub( .*)?|Docks( .*)?|Farm Road [1-6]|Farmland|Industrial Alleyways|Ocean Breeze|(Mer|Harvest|Elk|Cliff|Barb|Nightingale|Connudatus|Oxford|Starfish|High) Street)$/
    );
    const { core, defaults, crew } = this.street;
    const wren = ['wren', 'letter', 'tip', 'clapper'].includes(id);
    const [key, variant = ''] = id.split('-');
    const raid = Object.hasOwn(this.street.raids.terms, key) ? (key as Id) : undefined;
    const event = !!raid || id === 'claim';
    const bell = event || ['bell', 'clapper', 'dock', 'sneak', 'pursuit'].includes(id);
    const date = new DateTime(Time.year + 1, 6, event ? 1 : 12, wren ? 18 : id === 'round' ? 17 : 11, id === 'round' ? 40 : 0);
    const day = id === 'fraud' || id === 'board' ? 3 : 7;
    Debug.date(event ? date : id === 'sneak' ? new DateTime(date.year, date.month, date.day, 23, 55) : date.addDays((day + 7 - date.weekDay) % 7));
    V.StreetLife = clone(defaults);
    core.SugarCube.Wikifier.wikifyEval('<<endevent>><<unbindtemp>><<upperwear "school shirt">><<lowerwear "school trousers">><<dry_full>><<exposure>>');
    const equipment = core.get('Equipment');
    for (const slot of equipment && setup.clothes.handheld_left ? ['handheld', 'handheld_left'] : ['handheld']) {
      V.worn[slot] = clone(setup.clothes[slot][0]);
      V.carried[slot] = clone(setup.clothes[slot][0]);
    }
    if (equipment) V.Equipment.pockets = [];
    V.money = id === 'seller' ? 750000 : 20000;
    V.stress = V.drugged = V.drunk = 0;
    V.smuggler_pub_known = 1;
    V.outside = 0;
    if (id === 'bluff') return this.bluff();
    if (core.get('Countryside')) V.Countryside.orchard.farm_contract = null;
    for (const member of crew.members) {
      const memory = core.npc.memory('per:' + member.key);
      for (const job of ['shed', 'bank', 'freight', 'custody']) memory.delete('deadwood-reblooms:' + job);
      delete V.per_npc[member.key];
    }
    for (const name of ['Grant', 'Landry', 'Wren']) core.npc.memory(name).delete('deadwood-reblooms:receipt');
    V.pub_task_stat = 4;
    V.wren.heist = {};
    V.phase = 1;
    V.location = 'pub';
    Object.assign(C.npc.Landry, { init: 1, state: 'active', love: 20 });
    Memories.Landry.add('metPcAtPub');
    core.npc.memory('Landry').delete('deadwood-reblooms:round');
    core.npc.memory('Landry').delete('deadwood-reblooms:crate');
    core.npc.memory('Wren').delete('deadwood-reblooms:cart');
    core.npc.memory('Wren').delete('deadwood-reblooms:piano');
    if (id === 'landry') return 'Pub Landry';
    V.StreetLife.stage = 'wren';
    if (id === 'crew') return 'Pub Landry';
    if (bell || ['mickey', 'hiding', 'letter'].includes(id)) {
      V.mickeyPub = 2;
      V.pubfame = { seen: [], tasksDone: [], status: 'ready' };
      V.fameDecay = {};
      V.fameDecayTimer = {};
    }
    if (id === 'mickey' || id === 'hiding') {
      V.StreetLife.stage = 'mickey';
      V.chef_state = 1;
      V.bunstat = 0;
      if (id === 'hiding') Object.assign(V.pubfame, { status: 'hidingKnown', timer: 2 });
      return 'Pub Landry';
    }
    crew.introduce();
    crew.assign('rookie', 'scout');
    crew.assign('professional', 'carrier');
    V.eventskip = 1;
    if (id === 'round') {
      V.StreetLife.shift = { due: this.street.jobs.closing, stage: 'delivery' };
      return 'Industrial Alleyways';
    }
    Object.assign(C.npc.Wren, { init: 1, state: 'active', love: 40, trust: 0 });
    Memories.Wren.add('metPcAtSmugglerPub');
    if (id === 'seller') {
      V.wardrobe.handheld = [];
      Memories.Zephyr.add('metPcAtSmugglerPub');
      return 'Smuggler Pub';
    }
    if (id === 'cart') {
      V.StreetLife.stage = 'cart';
      return 'Docks';
    }
    if (id === 'wren' || id === 'letter') {
      if (id === 'letter') {
        V.StreetLife.stage = 'people';
        Memories.Wren.add('pcDeliveredMickeysLetter');
        V.pubfame.seen = ['wrenOldman', 'wrenLandry'];
        V.pubfame.tasksDone = ['wren'];
      }
      V.location = 'underground';
      V.outside = 0;
      return 'Smuggler Pub Wren Approach';
    }

    V.StreetLife.stage = 'done';
    crew.grow();
    if (id === 'race') return this.street.races.prepare();
    const transport = core.get('Transport');
    if (transport) {
      V.Transport = clone(transport.defaults);
      V.Transport.school.motor_vehicle.licensed = true;
      if (!raid) transport.garage.add('pickup', ['freight', 'parts', 'hunter'].includes(id) ? 'elk' : 'mer');
    }
    if (id === 'parts') {
      V.StreetLife.races.completed = 1;
      Time.setTime(17, 0);
    }
    if (id === 'freight' || id === 'parts') return 'Industrial Alleyways';
    core.SugarCube.Wikifier.wikifyEval('<<crimeClear "all">>');
    const armed = ['armed', 'offhand', 'draw', 'paired', 'longarm'].includes(id);
    if (armed || id === 'hunter') this.equip(id);
    if (id === 'hunter') {
      this.crime('bank', 5000);
      V.location = 'town';
      V.bus = 'elk';
      V.outside = 1;
      V.StreetLife.ammo.smoke = 2;
      return 'Deadwood Reblooms Street Wanted';
    }
    const grant = core.npc.memory('Grant');
    for (const key of ['statement', 'finding', 'handover', 'follow-up', 'bounty-paid']) grant.delete('deadwood-reblooms:' + key);
    if (bell) return this.heist(id, raid, variant);
    return this.grant(armed ? 'armed' : id);
  }

  private bluff(): string {
    V.location = 'underground';
    V.leftarm = V.rightarm = 0;
    V.eventskip = 1;
    Memories.Wren.add('metPcAtSmugglerPub');
    Memories.Zephyr.add('metPcAtSmugglerPub');
    const table = clone(DEFAULT_HOLDEM_STATE);
    const deck = window.deck();
    // 河牌圈只剩两人。玩家 J 高，熟客 K 高，跟注会输，加注能逼退熟客。
    const cards = [
      [14, 32],
      [2, 50],
      [3, 21]
    ];
    table.seats = ['player', 'regular', 'guest_2'].map((name, index) => {
      const total = [50, 80, 10][index];
      return { name, stack: 500 - total, cards: cards[index].map(i => deck[i]), folded: index === 2, street_bet: index === 1 ? 30 : 0, total, acted_at: index === 1 ? 30 : null };
    });
    Object.assign(table, { phase: 'river', joined: true, buy_in: 500, table_size: 3, button: 0, board: [0, 16, 31, 46, 9].map(i => deck[i]), current_bet: 30, last_raise: 30, pending: [0] });
    table.log.push({ seat: 1, action: 'raise', amount: 30 });
    V.StreetLife.pub_cards.session = { game: 'holdem', table };
    V.money -= table.buy_in;
    this.street.core.get('DeadwoodReblooms')!.random.reset(1000);
    return pubCardPassages.holdem;
  }

  private equip(id: string): void {
    const { core } = this.street;
    V.pain = V.tiredness = V.leftarm = V.rightarm = 0;
    if (id !== 'hunter') V.athletics = 1000;
    if (id === 'longarm') {
      V.StreetLife.ammo.rifle = 4;
      core.SugarCube.Wikifier.wikifyEval('<<generalWear "handheld" "rifle">>');
      return;
    }
    V.StreetLife.ammo.handgun = 3;
    core.SugarCube.Wikifier.wikifyEval('<<generalWear "handheld" "handgun">>');
    if (id === 'armed' || id === 'hunter') return;
    const { hands } = core.get('Equipment')!;
    if (id === 'draw') {
      const gun = V.worn.handheld;
      const pack = clone(setup.clothes.handheld.find((item: { name: string }) => item.name === 'tactical backpack'));
      pack.colour = 'black';
      pack[contents] = [gun];
      hands.hold('handheld', clone(setup.clothes.handheld[0]));
      hands.hold('handheld_left', pack);
      hands.refresh();
    } else {
      hands.swap();
      core.SugarCube.Wikifier.wikifyEval(id === 'paired' ? '<<generalWear "handheld" "small knife">>' : '<<generalWear "handheld" "backpack" "red">>');
    }
  }

  private heist(id: string, raid: Id | undefined, variant: string): string {
    const { core } = this.street;
    for (const name of ['Landry', 'Wren']) core.npc.memory(name).delete('deadwood-reblooms:bell');
    if (core.npc.get('per:hacker')) core.npc.memory('per:hacker').delete('deadwood-reblooms:bell');
    V.skulduggery = V.athletics = 1000;
    V.physique = V.physiquesize;
    V.tiredness = V.pain = V.temple_burden = 0;
    V.docks.suspicion = V.dock_security = 0;
    const { raids } = this.street;
    const landry = core.npc.memory('Landry');
    landry.delete('deadwood-reblooms:botched');
    for (const job of Object.keys(raids.terms)) landry.delete(`deadwood-reblooms:${job}`);
    for (const k of ['red-box', 'red-box-remark', 'shutter-remark', 'bank-cut', 'bank']) core.npc.memory('Wren').delete(`deadwood-reblooms:${k}`);
    if (core.get('Finance')) for (const k of ['gold-claim', 'red-box', 'tipped-off', 'tipped-off-remark', 'deceived', 'deceived-remark']) core.npc.memory('Marlow').delete(`deadwood-reblooms:${k}`);
    if (id === 'claim') {
      landry.record('deadwood-reblooms:box', 'delivered', 'paid');
      return raids.tables.debug('box', 'claim');
    }
    if (raid) {
      landry.record('deadwood-reblooms:bell', { stage: 'clean' }, 'paid');
      const history = { box: variant === 'marlow' ? 'empty' : 'delivered', casino: 'saved', files: 'copy', van: 'swap', tools: 'plates' };
      for (const [job, outcome] of Object.entries(history)) {
        if (job === raid) break;
        landry.record(`deadwood-reblooms:${job}`, outcome, 'paid');
      }
      if (variant === 'wren') core.npc.memory('Wren').record('deadwood-reblooms:red-box', 'wren', 'seen');
      V.StreetLife.raid = { id: raid, step: 'plan' };
      if (raid === 'tools') V.StreetLife.raid.route = raids.trail.owner;
      if (raid === 'box' && variant === 'caught') {
        raids.tables.debug(raid, variant);
        V.StreetLife.raid.step = 'caught';
        return 'Deadwood Reblooms Street Red Box';
      }
      if (raid === 'box' || raid === 'casino') return raids.tables.debug(raid, variant);
      if (raid === 'bank' && variant === 'caught') {
        raids.vault.debug(raid, variant);
        this.crime('bank', raids.terms.bank.crime);
        core.SugarCube.Wikifier.wikifyEval("<<deadwood-reblooms-raid-combat 'fight' 'Deadwood Reblooms Street Bank Escape'>>");
        Object.assign(V, { pain: 120, willpowerpain: 0 });
        return 'Deadwood Reblooms Street Dock Combat';
      }
      if (raid === 'bank' && (variant === 'split' || variant === 'hot')) {
        this.street.reputation = 50;
        if (variant === 'hot') this.crime('bank', 5000);
        V.StreetLife.raid.wren = true;
        raids.secure('crew');
        return 'Pub Landry';
      }
      if (raid === 'bank') return raids.vault.debug(raid, variant);
      return raids.trail.debug(raid, variant);
    }
    if (id === 'bell') return 'Pub Landry';
    if (id === 'pursuit') V.StreetLife.ammo.smoke = 2;
    V.StreetLife.heist = { stage: id === 'pursuit' ? 'alarm' : 'plan' };
    if (id === 'clapper') {
      V.location = 'underground';
      return 'Smuggler Pub Wren Approach';
    }
    V.location = 'docks';
    V.outside = 1;
    V.bus = 'mer';
    if (id === 'sneak') {
      V.bus = 'NE';
      return 'Docks Sneak';
    }
    return id === 'dock' ? 'Deadwood Reblooms Street Warehouse' : 'Deadwood Reblooms Street Dock Result';
  }

  private grant(id: string): string {
    const grant = this.street.core.npc.memory('Grant');
    Object.assign(C.npc.Grant, { init: id === 'station' ? 0 : 1, state: 'active', love: id === 'station' ? 0 : 25 });
    if (id === 'station') {
      grant.delete('cooperating');
      return 'Police Station';
    }
    grant.add('cooperating');
    if (id === 'bothSides' || id === 'straight') {
      const landry = this.street.core.npc.memory('Landry');
      landry.record('deadwood-reblooms:bell', { stage: 'clean' }, 'paid');
      if (id === 'bothSides') {
        grant.record('deadwood-reblooms:handover', { id: 'theft', result: 'willing' });
        V.StreetLife.bounty = { id: 'theft', stage: 'settlement', due: Time.date.timeStamp, crew: false };
      } else {
        landry.record('deadwood-reblooms:bank', 'crew', 'paid');
        V.StreetLife.retirement = { since: Time.date.timeStamp - 30 * TimeConstants.secondsPerDay + 60, crimes: window.crimeSumCountHistory() };
      }
      return 'Police Station';
    }
    if (id === 'gate' || id === 'wages') {
      V.StreetLife.slip = 'clerk';
      grant.record('deadwood-reblooms:receipt', id === 'gate');
      V.bus = 'mer';
      V.location = 'docks';
      V.outside = 1;
      return 'Docks';
    }
    if (id === 'feedback') {
      grant.record('deadwood-reblooms:handover', { id: 'pharmacy', result: 'willing' });
      return 'Deadwood Reblooms Street Grant';
    }
    if (id === 'finding') {
      grant.record('deadwood-reblooms:statement', true, 'deadwood-reblooms:van');
      Debug.date(Time.date.addDays(1));
      return 'Police Station';
    }
    if (['report', 'warrant', 'poster'].includes(id)) {
      if (id === 'report') this.crime('files', 200);
      else if (id === 'warrant') this.crime('van', 1000);
      else this.crime('bank', 5000);
      return 'Police Station';
    }
    if (id === 'slip') {
      this.street.missing.open();
      return 'Docks';
    }
    if (id === 'tip') {
      V.StreetLife.slip = 'held';
      C.npc.Wren.trust = 5;
      V.location = 'underground';
      return 'Smuggler Pub Wren Approach';
    }
    if (id === 'chase') {
      V.athletics = 1000;
      V.tiredness = 0;
    }
    return this.street.bounties.prepare(id);
  }
}
