import type { Id } from './Raids';
import Debug from '../DeadwoodReblooms/Debug';
import type StreetLife from '../StreetLife';

export default class StreetDebug {
  public constructor(private readonly street: StreetLife) {}

  public register(): void {
    const { core } = this.street;
    const finance = core.get('Finance');
    Debug.register('StreetLife', {
      title: ['Street life', '街头'],
      journal: "<<run maplebirch.get('StreetLife').debug.journal()>>",
      tests: [
        ['Landry · A missing crate', '兰德里 · 少了一箱', 'landry'],
        ['Arms dealer · School uniform', '武器商人 · 校服', 'seller'],
        ['Bounty · Armed confrontation', '悬赏 · 持枪对峙', 'armed'],
        ...(core.get('Equipment')
          ? [
              ['Tactical backpack · Draw a weapon', '战术背包 · 战斗取物', 'draw'],
              ['Bounty · Knife and handgun', '悬赏 · 小刀与手枪', 'paired'],
              ['Bounty · Two-handed rifle', '悬赏 · 双手持步枪', 'longarm'],
              ['Bounty · Gun in the off hand', '悬赏 · 副手持枪', 'offhand']
            ]
          : []),
        ['Wanted · Bounty hunter', '通缉 · 赏金猎人', 'hunter'],
        ...(core.get('Transport')
          ? [
              ['Night races · Start line', '街头赛车 · 起点', 'race'],
              ['Nell · Spare parts', '内尔 · 运送备件', 'parts']
            ]
          : []),
        ['Crew · Pick a pair', '街头同伙 · 分工', 'crew'],
        ['Last delivery of the day', '短工 · 临近收工', 'round'],
        ['Wren · Weekend at the pub', '伦恩 · 周末黄昏', 'wren'],
        ['Wren · A stuck wheel', '伦恩 · 卡住的车轮', 'cart'],
        ['Wren · A familiar messenger', '伦恩 · 替人送过信', 'letter'],
        ['Mickey · Who saw it?', '米奇 · 谁看见了？', 'mickey'],
        ['Mickey · Lying low', '米奇 · 避风头', 'hiding'],
        ['Dock theft · Landry', '码头窃案 · 兰德里', 'bell'],
        ['Dock theft · Wren', '码头窃案 · 伦恩', 'clapper'],
        ['Dock theft · Warehouse', '码头窃案 · 岸边仓库', 'dock'],
        ['Dock theft · Sneak in', '码头窃案 · 夜潜', 'sneak'],
        ['Dock theft · Pursuit', '码头窃案 · 追逐', 'pursuit'],
        ...(finance
          ? [
              ['Red box · Green jacket', '赌馆红盒 · 绿夹克', 'box'],
              ['Red box · The unpaid ticket', '赌馆红盒 · 没兑付的票根', 'claim'],
              ['Casino · Delivered to Landry', '赌馆豪劫 · 交给兰德里', 'casino'],
              ['Casino · Returned to Marlow', '赌馆豪劫 · 还给马洛', 'casino-marlow'],
              ['Casino · Wren saw the pass', '赌馆豪劫 · 伦恩见过通行证', 'casino-wren']
            ]
          : []),
        ['Town hall · The queue', '市政厅 · 排队', 'files'],
        ['Town hall · Closing time', '市政厅 · 临近关门', 'files-late'],
        ['Security van · Industrial alleyways', '押款车 · 工业区小巷', 'van'],
        ['Warehouse · The tools', '库房突袭 · 取工具', 'tools'],
        ...(finance
          ? [
              ['Bank · Loading bay', '银行豪劫 · 装卸口', 'bank'],
              ['Bank · Alarm', '银行豪劫 · 警铃', 'bank-alarm'],
              ['Bank · Getaway', '银行豪劫 · 撤离', 'bank-escape'],
              ['Bank · The split', '银行豪劫 · 终局分账', 'bank-split'],
              ['Bank · Wanted poster', '银行豪劫 · 通缉照与抽成', 'bank-hot']
            ]
          : []),
        ['Crew · Commercial freight', '同伙 · 商业货运', 'freight'],
        ['Missing crate · Docks', '失货案 · 码头', 'slip'],
        ['Missing crate · Wren’s tip', '失货案 · 伦恩的主意', 'tip'],
        ['Grant · First meeting', '格兰特 · 初见', 'station'],
        ['Grant · A missing photograph', '格兰特 · 丢失的照片', 'report'],
        ['Grant · Follow up a statement', '格兰特 · 证词的下文', 'finding'],
        ['Grant · The docker’s wages', '格兰特 · 工人的工资', 'wages'],
        ['Grant · The gatehouse', '格兰特 · 门岗的证词', 'gate'],
        ['Grant · The courier’s interview', '格兰特 · 药房来人', 'feedback'],
        ['Grant · Arrest warrant', '格兰特 · 逮捕令', 'warrant'],
        ['Grant · Wanted poster', '格兰特 · 通缉照', 'poster'],
        ['Grant · Wanted notices', '格兰特 · 悬赏', 'board'],
        ['Bounty · The bicycle thief', '悬赏 · 偷车贼', 'bicycles'],
        ['Bounty · The prize ticket scam', '悬赏 · 假奖券', 'tickets'],
        ['Bounty · A bogus collection', '悬赏 · 冒名募捐', 'collection'],
        ['Bounty · A pocketful of antiquities', '悬赏 · 一口袋古董', 'replicas'],
        ['Crew · Find the suspect', '同伙 · 找人', 'assault'],
        ['Crew · Give chase', '同伙 · 街头追逐', 'chase'],
        ...(finance ? [['Grant · Fraud', '格兰特 · 诈骗案', 'fraud']] : [])
      ].map(([en, cn, id]) => [en, cn, `<<deadwood-reblooms-debug-street '${id}'>>`])
    });
  }

  public journal(): void {
    Debug.journal('<<deadwood-reblooms-street-journal true>>', {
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
      /^(Deadwood Reblooms Street .*|Deadwood Reblooms (Financial Centre|Finance (?:Casino|Holdem|Three Card|Blackjack(?: Rules)?)|Casino .*|Transport .*)|School Library|Tailor Shop|Park|Museum|Shopping Centre|Arcade|Town Hall( Wait)?|Hospital Foyer|Police (Station|Cell)|Pub( .*)?|Smuggler Pub( .*)?|Docks( .*)?|Farm Road [1-6]|Farmland|Industrial Alleyways|Ocean Breeze|(Mer|Harvest|Elk|Cliff|Barb|Nightingale|Connudatus|Oxford|Starfish|High) Street)$/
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
    for (const slot of equipment ? ['handheld', 'handheld_left'] : ['handheld']) {
      V.worn[slot] = clone(setup.clothes[slot][0]);
      V.carried[slot] = clone(setup.clothes[slot][0]);
    }
    if (equipment) V.Equipment = { pockets: [] };
    V.money = id === 'seller' ? 750000 : 20000;
    if (core.get('Countryside')) V.Countryside.orchard.farm_contract = null;
    for (const member of crew.members) {
      const memory = core.npc.memory('per:' + member.key);
      for (const job of ['shed', 'bank', 'freight', 'custody']) memory.delete('deadwood-reblooms:' + job);
      delete V.per_npc[member.key];
    }
    for (const name of ['Grant', 'Landry', 'Wren']) core.npc.memory(name).delete('deadwood-reblooms:receipt');
    V.stress = V.drugged = V.drunk = 0;
    V.pub_task_stat = 4;
    V.smuggler_pub_known = 1;
    V.wren.heist = {};
    V.phase = 1;
    V.location = 'pub';
    V.outside = 0;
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
    for (const key of ['statement', 'finding', 'handover', 'follow-up']) grant.delete('deadwood-reblooms:' + key);
    if (bell) return this.heist(id, raid, variant);
    return this.grant(armed ? 'armed' : id);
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
      pack.deadwood_reblooms_contents = [gun];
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
      if (raid === 'box' || raid === 'casino') return raids.tables.debug(raid, variant);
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
