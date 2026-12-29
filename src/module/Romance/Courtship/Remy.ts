// 夜访办公室与周四探访取材自查查查茶子的 Remy Love Mod（github.com/chazi152/Remy_love_mod）。
const office = 'deadwood-reblooms:office';
const fare = 'deadwood-reblooms:carriage';
const returned = 'deadwood-reblooms:returned';
const yard = 'deadwood-reblooms:yard';
type Terms = 'lessons' | 'public' | 'open';
const suspicion = { name: 10, rate: 35, horse: 0, gate: 0, ride: 0, groom: 0, snoop: 30, help: -15, lead: -15, tack: -15 };

export default class Remy {
  public register(core: typeof maplebirch): void {
    core.npc.add({ nam: 'Remy' }, { important: () => C.npc.Remy.suspicion > 0 || !!core.get('Romance')?.courtship.familiar('Remy') });
    core.npc.addStats({
      suspicion: {
        position: 1,
        name: () => lanSwitch('Suspicion', '戒心'),
        value: () => T.npcData.suspicion,
        maxValue: 100,
        activeIcon: 'img/misc/icon/romance/suspicion.png',
        inactiveIcon: 'img/misc/icon/romance/suspicion-empty.png',
        color: 'purple',
        requirements: () => T.npcData.nam === 'Remy' && !(V.ivoryWraith.mimic.pcSawThrough && V.ivoryWraith.mimic.npc === 'Remy')
      }
    });
    // 战斗会推进时间。以押送的实际结果为准，不能拿开打时刻跟入场时刻相比。
    core.tool.addTo('Header', {
      passage: 'Street Van Escape',
      type: 'function',
      widget: 'deadwood-reblooms-remy-escape',
      func: () => {
        const memory = core.npc.memory('Remy');
        if (memory.recall(returned)?.data === 'escort') memory.record(returned, 'box');
      }
    });
    core.tool.macro.before('badEndTracking', function () {
      if (this.args[0] !== 'Underground Farm') return;
      const memory = core.npc.memory('Remy');
      if (memory.recall(returned)?.data !== 'escort') return;
      if (V.passage === 'Street Van Fight Finish' && V.phaselast === 'riding') this.args[1].reason = 'uFarmRidingSchool';
      memory.record(returned, 'box');
    });
    core.tool.addTo(
      'BeforeLinkZone',
      { passage: 'Riding School Register', widget: 'deadwood-reblooms-remy-office' },
      { passage: 'Livestock Cell Remy', widget: 'deadwood-reblooms-remy-cell' },
      { passage: ['Livestock Field', 'Livestock Barn'], widget: 'deadwood-reblooms-remy-gift' }
    );
  }

  public get open(): boolean {
    return !(['saved', 'fallen', 'kicked'].includes(V.avery_fate) && !Memories.Remy.has('pcSawMask')) && !V.worn.face.type.includes('gag');
  }

  public get stay() {
    return V.badEndStats.findLast((entry: { source: string; reasonEnd?: string }) => entry.source === 'Underground Farm' && entry.reasonEnd !== 'uFarmEscapedFamiliar');
  }

  // 原版荒原押送也会写 uFarmRidingSchool。只有亲眼见到雷米叫来马夫，才知道谁下的令。
  public get terms(): Terms | 'farm' | 'sent' | 'box' | undefined {
    const reply = maplebirch.npc.memory('Remy').recall(returned);
    const choice = reply?.data as Terms | 'box' | 'escort' | undefined;
    if (Memories.Remy.has('keptPcAtUndergroundFarm')) {
      if (!reply) return 'farm';
      const stay = this.stay;
      if (stay && stay.trackedStart > reply.at) return 'farm';
      if (choice === 'box' && stay?.trackedStart === reply.at && stay.reasonStart === 'uFarmRidingSchool') return 'sent';
    }
    return choice === 'escort' ? 'box' : choice;
  }

  public get returning(): boolean {
    const terms = this.terms;
    return !!terms && terms !== 'public' && terms !== 'open';
  }

  public get reconsider(): boolean {
    const memory = maplebirch.npc.memory('Remy');
    const visit = memory.recall(yard);
    return this.terms === 'public' && !this.guarded && !!visit && visit.at > memory.recall(returned)!.at && visit.at < Time.date.midnight.timeStamp && (visit.data === 'lead' || visit.data === 'tack');
  }

  public answer(choice: Terms | 'end'): void {
    const memory = maplebirch.npc.memory('Remy');
    if (choice === 'end') {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<loveInterestRemove "Remy">>');
      memory.add('deadwood-reblooms:ended');
    } else memory.record(returned, choice);
  }

  public get guarded(): boolean {
    return C.npc.Remy.suspicion >= 30;
  }

  public get privateVisit(): boolean {
    const terms = this.terms;
    return !this.guarded && (!terms || terms === 'open');
  }

  public get quote(): boolean {
    return this.terms !== 'public' && C.npc.Remy.suspicion < 100 && maplebirch.npc.memory('Wren').has('deadwood-reblooms:live-cargo') && !maplebirch.npc.memory('Remy').has(fare);
  }

  public get evening(): number {
    return Time.date.midnight.addDays(Time.hour < 12 ? -1 : 0).timeStamp;
  }

  public get night(): number {
    if (
      V.passage !== 'Riding School Register' ||
      Time.dayState !== 'night' ||
      V.weekly.theft.ridingSchool ||
      maplebirch.get('Finance')?.realEstate.rural.present('Remy') ||
      C.npc.Remy.suspicion >= 100 ||
      V.replayScene ||
      V.frozenValues ||
      V.statFreeze ||
      V.eventforced ||
      V.combat ||
      V.possessed
    )
      return 0;
    if (!Memories.Remy.has('metAtRidingSchool') || C.npc.Remy.state !== 'active' || V.remy.lastMetAt === 'undergroundFarm') return 0;
    const previous = maplebirch.npc.memory('Remy').recall(office);
    const count = previous?.count ?? 0;
    return previous?.id !== this.evening && count < 3 && C.npc.Remy.love >= 30 + count * 20 ? count + 1 : 0;
  }

  public listen(): boolean {
    const stage = this.night;
    if (!stage || !maplebirch.npc.memory('Remy').record(office, undefined, this.evening)) return false;
    if (stage === 3) C.npc.Remy.suspicion = Math.min(100, C.npc.Remy.suspicion + 50);
    return true;
  }

  public yard(action: keyof typeof suspicion): boolean {
    const memory = maplebirch.npc.memory('Remy');
    const deal = action === 'name' || action === 'rate' || action === 'horse';
    if (deal && (!this.quote || (action === 'rate' && (memory.recall(office)?.count ?? 0) < 2))) return false;
    if (!memory.record(yard, action, Time.date.midnight.timeStamp)) return false;
    C.npc.Remy.suspicion = Math.clamp(C.npc.Remy.suspicion + suspicion[action], 0, 100);
    // 谈崩时雷米还没答应出价，不能回去给伦恩捎话。
    if (deal && C.npc.Remy.suspicion < 100) memory.record(fare, action);
    return true;
  }
}
