import Charlie from './Courtship/Charlie';
import Mason from './Courtship/Mason';
import Remy from './Courtship/Remy';
import Wren from './Courtship/Wren';

export const venues = {
  Charlie: 'Dance Studio',
  Remy: 'Riding School',
  Wren: 'Smuggler Pub Wren Approach',
  Mason: 'Mason Pond Chat'
} as const;
export type Partner = keyof typeof venues;

const visits = 'deadwood-reblooms:company';
const dates = 'deadwood-reblooms:date';
const dating = 'deadwood-reblooms:dating';
const friends = 'deadwood-reblooms:friends';

export default class Courtship {
  public readonly charlie = new Charlie();
  public readonly mason = new Mason();
  public readonly wren = new Wren();
  public readonly remy = new Remy();

  public constructor(private readonly core: typeof maplebirch) {}

  public register(): void {
    this.charlie.register(this.core);
    this.mason.register(this.core);
    this.remy.register(this.core);
    this.wren.register(this.core);
    for (const name of Object.keys(venues) as Partner[]) {
      this.core.npc.add(
        { nam: name },
        { loveInterest: true, romance: [() => C.npc[name].state === 'active' && (name !== 'Remy' || (V.remy.lastMetAt !== 'undergroundFarm' && !this.remy.returning)) && this.together(name)] }
      );
      this.core.tool.addTo('BeforeLinkZone', { passage: venues[name], widget: "deadwood-reblooms-company '" + name + "'" });
    }
  }

  public together(name: Partner): boolean {
    const memory = this.core.npc.memory(name);
    return memory.has(dating) && (name !== 'Remy' || !memory.has('deadwood-reblooms:ended'));
  }

  public known(name: Partner): boolean {
    const npc = C.npc[name];
    if (npc.init !== 1 || npc.state !== 'active') return false;
    switch (name) {
      case 'Mason':
        return Memories.Mason.has('toldPcAboutPond') && Memories.Mason.has('firstPondVisit') && npc.love >= 15;
      case 'Charlie':
        return Memories.Charlie.has('firstLesson') && npc.love >= 0;
      case 'Wren':
        return Memories.Wren.has('metPcAtSmugglerPub');
      case 'Remy':
        return Memories.Remy.has('metAtRidingSchool') && V.remy.lastMetAt !== 'undergroundFarm' && !this.core.npc.memory('Remy').has('deadwood-reblooms:ended');
    }
  }

  public met(name: Partner): boolean {
    return this.core.npc.memory(name).recall(visits)?.id === Time.date.midnight.timeStamp;
  }

  public familiar(name: Partner): boolean {
    const history = this.core.npc.memory(name).recall(visits);
    return this.together(name) || (!!history && (name !== 'Remy' || history.count >= 3));
  }

  // 原版未放行时不在强制剧情、夜间送行或地下农场重逢中插入普通选项。
  public here(name: Partner): boolean {
    if (
      (name !== 'Mason' && V.passage !== venues[name] && !(name === 'Wren' && V.passage === 'Smuggler Pub Wren')) ||
      V.eventforced ||
      V.combat ||
      V.nextPassage ||
      V.nextPassageCheck ||
      V.possessed ||
      V.replayScene ||
      V.statFreeze ||
      V.frozenValues ||
      V.exposed > 0 ||
      V.stress >= V.stressmax ||
      !this.known(name)
    )
      return false;
    const mod = this.core.get('DeadwoodReblooms')!;
    switch (name) {
      case 'Wren':
        return this.wren.free && mod.link('Smuggler Pub Wren Chat');
      case 'Mason':
        return this.mason.here;
      case 'Charlie':
        return this.charlie.free && Time.openingHours(15) && mod.link('Dance Studio Changing Room') && (this.familiar(name) || (V.passagePrev === 'Dancing Lesson' && V.danceStudio.stage >= 2));
      case 'Remy':
        return (
          this.remy.open &&
          Time.openingHours(15) &&
          mod.link('Farmland') &&
          (this.together(name) || this.core.npc.memory(name).has(visits) || !!this.remy.terms || (V.passagePrev === 'Riding School Lesson' && V.riding_lesson >= 3))
        );
    }
  }

  public offer(name: Partner) {
    const memory = this.core.npc.memory(name);
    const count = memory.recall(visits)?.count ?? 0;
    const previous = memory.recall(dates);
    const npc = C.npc[name];
    if (name === 'Mason') {
      if (this.mason.reserved || count < 2 || npc.love < 25) return;
      return previous && count >= 3 && npc.love >= 35 && !this.together(name) ? 'commit' : 'date';
    }
    if (name === 'Charlie') {
      if (!this.charlie.free || count < 2 || npc.love < 20 || npc.rapport < 20) return;
      if (previous && count >= 3 && npc.love >= 30 && npc.rapport >= 40 && !this.together(name)) return 'commit';
      if (Time.openingHours(45)) return 'date';
      return;
    }
    if (name === 'Wren') {
      if (npc.trust < 15 || npc.love < 30 || count < 2) return;
      if (previous && npc.love >= 45 && npc.trust >= 30 && count >= 3 && !this.together(name)) return 'commit';
      if (this.wren.remaining >= 45) return 'date';
      return;
    }
    if (!this.remy.privateVisit || npc.love < 20 || count < 3) return;
    if (!previous || (this.remy.terms === 'open' && previous.at < memory.recall('deadwood-reblooms:returned')!.at)) return Time.openingHours(45) ? 'tea' : undefined;
    if (previous.count >= 2 && npc.love >= 30 && count >= 5 && !this.together(name)) return 'commit';
    if (!Time.openingHours(45)) return;
    return npc.suspicion > 0 || ['rain', 'snow'].includes(Weather.precipitation) ? 'stable' : 'drive';
  }

  public meet(name: Partner, choice = 'visit'): boolean {
    if (this.met(name) || !this.here(name)) return false;
    if (choice === 'ask') {
      const offer = this.offer(name);
      if (!offer) return false;
      choice = offer;
    } else if (name === 'Wren') {
      if (choice === 'fare') {
        if (!this.wren.report()) return false;
      } else choice = this.wren.cards();
    } else if (name === 'Remy') {
      if ((choice === 'return') !== this.remy.returning) return false;
      if ((choice === 'fare' && !this.remy.quote) || (choice === 'resume' && !this.remy.reconsider)) return false;
    }
    const memory = this.core.npc.memory(name);
    if (!memory.record(visits, choice, Time.date.midnight.timeStamp)) return false;
    const agenda = this.core.get('Equipment')?.phone.agenda;
    if (name === 'Mason') {
      if (V.passage === 'Mason Pond Chat') agenda?.attend(name, Time.date.timeStamp - 1800);
    } else if (name !== 'Remy' || (choice === 'visit' && this.remy.privateVisit)) agenda?.attend(name);
    if (name === 'Remy' && this.core.get('Finance')?.realEstate.rural.sluice.lock === 'changed') memory.record('deadwood-reblooms:sluice', 'old');
    return true;
  }

  public scene(name: Partner): string | undefined {
    const visit = this.core.npc.memory(name).recall(visits);
    if (visit?.id === Time.date.midnight.timeStamp && V.passage === 'Deadwood Reblooms Company ' + name) return visit.data as string;
  }

  public decide(name: Partner, answer: 'yes' | 'friends', result?: string): boolean {
    const scene = this.scene(name);
    if (!scene || !['date', 'tea', 'drive', 'stable', 'commit'].includes(scene) || !this.known(name)) return false;
    const memory = this.core.npc.memory(name);
    if (answer === 'friends') return !this.together(name) && memory.add(friends);
    if (scene === 'commit') {
      if (!memory.add(dating)) return false;
      if (!isLoveInterest(name)) this.core.SugarCube.Wikifier.wikifyEval(`<<loveInterestAdd "${name}">>`);
    } else if (!memory.record(dates, result ?? scene, Time.date.midnight.timeStamp)) return false;
    memory.delete(friends);
    return true;
  }

  public interested(name: Partner): boolean {
    if (!this.known(name) || !this.familiar(name) || this.met(name)) return false;
    if (name === 'Remy') return this.remy.open && this.remy.privateVisit && C.npc.Remy.love >= 15;
    if (name === 'Wren') return C.npc.Wren.trust >= 0 && C.npc.Wren.love >= 30;
    return C.npc[name].love >= 25 && (name === 'Mason' ? !this.mason.reserved : this.charlie.free);
  }
}
