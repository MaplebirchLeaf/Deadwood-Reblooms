import Sydney from './Sydney';
import Daily from './Daily';
import Pursuit from './Pursuit';
import dialogue from '@/assets/NPCTransformations/kin.yaml';
import Reactions from '../DeadwoodReblooms/Reactions';
import Invitations from '../DeadwoodReblooms/Invitations';

const bond = 'deadwood-reblooms:kin';

export default class Kin {
  public readonly daily = new Daily(this);
  public readonly pursuit = new Pursuit();
  public readonly lines = new Reactions(dialogue);
  public readonly treatment = ['seeking', 'regret', 'mist', 'second'];
  public readonly cost = 250;
  public readonly sip = 160;

  public apply(core: typeof maplebirch): void {
    this.daily.apply(core);
    this.pursuit.apply(core);
    const tf = core.npc.Transformation;
    for (const name of this.lines.names) {
      tf.add(name, 'vampire', {
        levels: [1, 2],
        type: 'vampire',
        body(body) {
          body.eyeColour = 'red';
        }
      });
    }
    core.dynamic.Time.add('onThread', 'deadwood-reblooms-kin', {
      cond: data => !!data.passed && !V.statFreeze && !V.frozenValues && !V.replayScene,
      action: ({ currentDate }) => {
        for (const name of this.lines.names) {
          const memory = core.npc.memory(name);
          const last = memory.recall(bond);
          if (!last) continue;
          const hours = (currentDate!.timeStamp - last.at) / TimeConstants.secondsPerHour;
          if (last.data === 'shared') {
            const incubation = core.get('MoreTransformations')!.vampire.config.incubation;
            if (hours < incubation) continue;
            tf.set(name, 'vampire', 1);
            // 一次跳过数天也从实际转化时间算起。
            memory.record(bond, 'awoke', last.at + incubation * TimeConstants.secondsPerHour);
          } else if (hours >= 120 && tf.level(name, 'vampire') === 2 && this.daily.thirst(name, last, hours) >= 120) {
            // 獠牙自然消退不抹掉上次饮血的经过。红瞳要服药才会褪去。
            tf.set(name, 'vampire', 1);
          }
        }
      }
    });
  }

  // 供血不等于接受转化。即使玩家已经退化，也能继续照顾同伴。
  public stage(name: string) {
    if (!this.lines.names.includes(name)) return;
    const level = maplebirch.npc.Transformation.level(name, 'vampire');
    const last = maplebirch.npc.memory(name).recall(bond);
    if (!level) return last?.data === 'shared' ? 'waiting' : undefined;
    if (!last) return level === 2 ? 'fangs' : 'eyes';
    const hours = (Time.date.timeStamp - last.at) / TimeConstants.secondsPerHour;
    if (last.data === 'receded') return hours < 24 ? 'rest' : 'second';
    if (last.data === 'hurt') return 'seeking';
    const thirst = this.daily.thirst(name, last, hours);
    if (name === 'Robin' && last.data !== 'awoke' && thirst >= 48 && Memories.Robin.has('rapedPcUnderLandfillMist')) return 'mist';
    if (this.pursuit.regrets(name, last.at)) return 'regret';
    if (level === 1) {
      const since = last.data === 'awoke' && typeof last.id === 'number' ? last.id : last.at;
      return last.data === 'awoke' && Time.date.timeStamp - since < 7 * TimeConstants.secondsPerDay ? 'eyes' : 'faded';
    }
    if (thirst < 0) return 'fangs';
    if (thirst < 48) return 'hungry';
    return 'starved';
  }

  public familiar(name: string): boolean {
    if (!this.lines.names.includes(name)) return false;
    const vampire = maplebirch.get('MoreTransformations')!.vampire;
    if (vampire.level !== 6 || !Invitations.partner(name)) return false;
    const memory = maplebirch.npc.memory(name);
    const last = memory.recall(bond);
    const fed = memory.recall('deadwood-reblooms:blood');
    return fed?.data === 'fed' && (!last || ((last.data === 'cured' || last.data === 'averted') && last.at < fed.at));
  }

  public answer(name: string) {
    const npc = C.npc[name];
    const memory = maplebirch.npc.memory(name);
    const visits = memory.history('deadwood-reblooms:blood', memory.recall(bond)?.at);
    const lastBite = visits.map(entry => entry.data).lastIndexOf('bitten');
    const gifts = visits.slice(lastBite + 1).filter(entry => entry.data === 'fed').length;
    if (npc.love < (name === 'Kylar' ? 50 : 70) || (lastBite >= 0 && gifts < 2)) return 'refuse';
    switch (name) {
      case 'Robin':
        if (npc.trauma >= 20 || V.robin.hurt.daysLeft) return 'refuse';
        return gifts >= 2 ? 'agree' : 'wait';
      case 'Sydney':
        if (Sydney.corrupt) return 'agree';
        return V.templePromised === 'Sydney' && gifts >= 2 ? 'promise' : 'wait';
      case 'Kylar':
        if (Invitations.kylarBusy || npc.rage >= 60 || ['escape', 'refuse', 'Mock'].includes(String(Invitations.kylarAbduction?.reply))) return 'refuse';
        return gifts >= 2 ? 'agree' : 'wait';
    }
    return 'refuse';
  }

  public exchange(name: string): boolean {
    const vampire = maplebirch.get('MoreTransformations')!.vampire;
    if (!Invitations.partner(name) || !vampire.donors.willing(name)) return false;
    return name !== 'Kylar' || C.npc.Kylar.rage < 60;
  }

  public get garlic(): number {
    return maplebirch.get('Countryside')?.inventory.available('garlic_bulb') ?? V.foodstuff.garlic_bulb.amount;
  }

  public act(name: string, choice: string): boolean {
    if (
      V.passage !== 'Deadwood Reblooms Blood Companion' ||
      V.NPCList[0]?.fullDescription !== name ||
      !Invitations.available(name) ||
      V.ivoryWraith.mimic.npc === name ||
      V.statFreeze ||
      V.replayScene ||
      V.frozenValues ||
      V.nextPassage ||
      V.nextPassageCheck ||
      V.combat ||
      V.possessed ||
      V.eventforced ||
      V.phase !== 1
    )
      return false;
    const stage = this.stage(name);
    const memory = maplebirch.npc.memory(name);
    const tf = maplebirch.npc.Transformation;
    const vampire = maplebirch.get('MoreTransformations')!.vampire;
    let reply: string;
    if (choice === 'share') {
      if (stage || !this.familiar(name) || !['agree', 'promise'].includes(this.answer(name)) || vampire.blood < this.cost || !vampire.fangs) return false;
      vampire.blood -= this.cost;
      reply = 'shared';
    } else if (choice === 'drink') {
      if (stage !== 'fangs' || !this.exchange(name) || !vampire.fangs || vampire.blood >= 750 || vampire.donors.drained(name)) return false;
      if (!memory.record('deadwood-reblooms:blood', 'fed', Time.date.midnight.timeStamp)) return false;
      // 回供只转移血量，不增加狩猎进度，也不享受血月加成。
      vampire.blood += 100;
      reply = 'took';
    } else if (choice === 'remedy') {
      if (!stage || stage === 'rest' || this.garlic < 1 || !maplebirch.tool.patch.foodstuff.consume('garlic_bulb')) return false;
      const partial = tf.level(name, 'vampire') === 2;
      if (partial) tf.set(name, 'vampire', 1);
      else tf.clear(name, 'vampire');
      reply = partial ? 'receded' : stage === 'waiting' ? 'averted' : 'cured';
    } else {
      if (stage !== 'eyes' && stage !== 'hungry' && stage !== 'starved' && stage !== 'faded') return false;
      if (choice === 'give') {
        if (stage === 'faded' || !vampire.active || vampire.blood < this.sip || !this.exchange(name)) return false;
        vampire.blood -= this.sip;
        reply = stage === 'starved' ? 'hurt' : 'gave';
      } else {
        if (choice !== 'bottle' || !maplebirch.tool.patch.foodstuff.consume('bottled_blood')) return false;
        reply = stage === 'eyes' || stage === 'faded' ? 'drank' : 'refilled';
      }
      tf.set(name, 'vampire', 2);
    }
    memory.record(bond, reply);
    V.phase = reply;
    return true;
  }
}
