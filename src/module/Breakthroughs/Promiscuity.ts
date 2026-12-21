import { activeNPC, hasPenis, penisAvailable } from './Promiscuity/Target';
import Grip from './Promiscuity/Grip';
import NPCDoublePenetration, { type NPCDoubleOrifice as PenisDestination } from './Promiscuity/NPCDoublePenetration';
import type Breakthroughs from '../Breakthroughs';

export type GuideDestination = `${'player' | 'NPC'}-${PenisDestination}`;

const requests = {
  'hand-vagina': ['hand', 'vagina'],
  'hand-penis': ['hand', 'penis'],
  'hand-anus': ['hand', 'anus'],
  'mouth-kiss': ['mouth', 'mouth'],
  'mouth-chest': ['mouth', 'chest'],
  'mouth-thigh': ['mouth', 'thigh'],
  'mouth-bottom': ['mouth', 'bottom'],
  'mouth-vagina': ['mouth', 'vagina'],
  'mouth-penis': ['mouth', 'penis'],
  'mouth-anus': ['mouth', 'anus'],
  'offer-penis-to-mouth': ['penis', 'mouth'],
  'offer-vagina-to-mouth': ['vagina', 'mouth'],
  'offer-anus-to-mouth': ['anus', 'mouth'],
  'penetrate-vagina': ['penis', 'vagina'],
  'penetrate-anus': ['penis', 'anus'],
  'penetrate-player-vagina-double': ['player', 'vagina'],
  'penetrate-player-anus-double': ['player', 'anus'],
  'penetrate-npc-vagina-double': ['npc', 'vagina'],
  'penetrate-npc-anus-double': ['npc', 'anus']
} as const;
type Request = keyof typeof requests;
type Part = (typeof requests)[Request][1];
type Source = Exclude<(typeof requests)[Request][0], 'player' | 'npc'>;

export default class Promiscuity {
  public readonly requests = requests;
  public readonly penisAvailable = penisAvailable;
  public readonly grip = new Grip();
  public readonly doublePenetration = new NPCDoublePenetration();

  public constructor(private readonly breakthroughs: Breakthroughs) {}

  public attributesFor(index: number): Array<'promiscuity' | 'deviancy'> {
    const npc = activeNPC(index);
    if (!npc) return [];
    if (V.enemytype === 'man') {
      const name = V.npc[V.npcrow.indexOf(index)] ?? npc.fullDescription;
      return name?.trim() && V.settings.transformAnimalEnabled && this.breakthroughs.core.npc.Transformation.level(name, 'fox') > 0 ? ['promiscuity', 'deviancy'] : ['promiscuity'];
    }
    if (V.enemytype !== 'beast') return [];
    const type = npc.type!.replace(/(?:boy|girl)$/, '');
    const settingType = ({ bull: 'cow', centaur: 'horse', harpy: 'hawk', creature: 'wolf' } as Record<string, string>)[type] ?? type;
    return window.beastSexEnabledForType(settingType, npc.monster === 'monster') ? ['deviancy'] : [];
  }

  public hasAccess(index: number): boolean {
    return this.attributesFor(index).some(attribute => V.Breakthroughs.lock[attribute] && V[attribute] >= this.breakthroughs.normalCeiling(attribute));
  }

  public canAct(index: number): boolean {
    return V.combat === 1 && V.position !== 'stalk' && V.walltype !== 'front' && !V.gloryhole && this.hasAccess(index);
  }

  public canKiss(): boolean {
    const npc = V.NPCList[V.mouthtarget];
    const face = V.worn.face.type;
    return (
      V.combat === 1 &&
      V.consensual === 1 &&
      V.enemytype !== 'beast' &&
      !V.gloryhole &&
      V.head !== 'grappled' &&
      V.head !== 'bound' &&
      !face.includes('face_covering') &&
      !face.includes('gag') &&
      V.mouthuse === 'kiss' &&
      ['kissentrance', 'kissimminent', 'kiss'].includes(V.mouthstate) &&
      typeof npc?.mouth === 'string' &&
      npc.mouth.includes('kiss') &&
      npc.location.genitals !== 'head'
    );
  }

  public canGuide(target: number, destination: GuideDestination): boolean {
    if (!this.canAct(target)) return false;
    const part = destination.endsWith('vagina') ? 'vagina' : 'anus';
    if (destination.startsWith('NPC-')) return this.doublePenetration.canJoinNPC(target, part);
    if (V[`${part}use`] === 'penis') return this.doublePenetration.canInvite(target, part);
    return this.canAsk(`penetrate-${part}`, target);
  }

  public canReceive(part: PenisDestination): boolean {
    const second = V[`${part}doubletarget`];
    return V[`${part}state`] === 'penetrated' && this.canAct(second) && this.doublePenetration.canJoinPlayer(second, part);
  }

  public anusAvailable(target: number): boolean {
    const npc = activeNPC(target);
    if (!npc) return false;
    const occupied = [npc.penis, npc.vagina].some(value => typeof value === 'string' && value.includes('otheranus'));
    return !occupied && (npc.penis === 0 || npc.vagina === 0);
  }

  // 仅补充原版因目标正在做其他动作而省略的入口。
  public canPress(part: PenisDestination): boolean {
    const target = V.penistarget;
    if (!this.canAct(target) || !V.player.penisExist || V.penisuse || V.penisstate === 'clothed' || playerChastity('penis')) return false;
    const npc = V.NPCList[target];
    if (npc.stance === 'topface' || (!npc.location.genitals && npc.location.head !== 'genitals') || npc.chastity[part].includes('chastity')) return false;
    return part === 'vagina' ? npc.vagina === 0 : V.settings.analEnabled && this.anusAvailable(target);
  }

  public canSwitch(part: PenisDestination): boolean {
    const target = V.penistarget;
    if (!this.canAct(target) || !V.player.penisExist || playerChastity('penis')) return false;
    const npc = V.NPCList[target];
    if (npc.chastity[part].includes('chastity')) return false;
    if (part === 'vagina') return !!this.doublePenetration.stage('anus') && (npc.vagina === 0 || String(npc.vagina).includes('otheranus'));
    return V.settings.analEnabled && !!this.doublePenetration.stage('vagina') && !String(npc.penis).includes('otheranus') && ['penisentrance', 'penisimminent', 'penis'].includes(npc.vagina);
  }

  public switchTo(part: PenisDestination): boolean {
    if (!this.canSwitch(part)) return false;
    this.releasePart(part === 'vagina' ? 'anus' : 'vagina', V.penistarget);
    return true;
  }

  public get exposed(): boolean {
    const { over_lower, lower, under_lower, genitals } = V.worn;
    return (
      over_lower.vagina_exposed >= 1 && under_lower.vagina_exposed >= 1 && genitals.vagina_exposed >= 1 && (lower.vagina_exposed >= 1 || setup.clothes.lower[clothesIndex('lower', lower)].skirt >= 1)
    );
  }

  public canRequest(target: number): boolean {
    return V.combat === 1 && V.enemytype === 'man' && V.position !== 'stalk' && this.hasAccess(target);
  }

  // 请求可以调整同一人的位置，不能挤掉另一名参与者。
  public canAsk(action: Request, target: number, exposed = this.exposed): boolean {
    const npc = activeNPC(target);
    if (!npc || !requests[action]) return false;
    const [source, part] = requests[action];
    const behind = V.walltype !== 'front';
    if (source === 'npc') return this.doublePenetration.canJoinNPC(target, part);
    if (source === 'player') return behind && exposed && this.doublePenetration.canInvite(target, part);
    if (V[`${part}state`] === 'clothed') return false;
    if (part === 'mouth' || part === 'chest') {
      if ((V.position === 'wall' && behind) || V.gloryhole) return false;
      if (part === 'mouth' && (V.head === 'bound' || V.worn.face.type.includes('face_covering') || V.worn.face.type.includes('gag'))) return false;
    } else {
      if (!behind) return false;
      if (part !== 'thigh' && part !== 'bottom') {
        if (!exposed || playerChastity(part)) return false;
        if (part === 'anus' ? !V.settings.analEnabled : !V.player[`${part}Exist`]) return false;
      }
    }
    if (V[`${part}use`]) {
      const occupied = this.occupiedBy(part);
      if (this.owner(part) !== target || !occupied || occupied === source) return false;
    }
    switch (source) {
      case 'hand':
        return npc.lefthand !== 'none' || npc.righthand !== 'none';
      case 'mouth':
        return npc.mouth !== 'none';
      case 'penis':
        return hasPenis(target);
      case 'vagina':
        return V.settings.facesitEnabled && npc.vagina !== 'none' && npc.vagina !== 'clothed' && !npc.chastity.vagina.includes('chastity');
      case 'anus':
        return (
          V.settings.analEnabled &&
          V.settings.analingusGivingEnabled &&
          npc.penis !== 'clothed' &&
          !npc.chastity.anus.includes('chastity') &&
          (npc.vagina === 0 || String(npc.vagina).includes('otheranus'))
        );
    }
  }

  private owner(part: Part): number | null {
    return part === 'bottom' ? V.Breakthroughs.promiscuity.bottom_target : V[`${part}target`];
  }

  private occupiedBy(part: Part): Source | undefined {
    const use = String(V[`${part}use`]);
    if (use === 'penisdouble') return;
    if (use === '1' || use.includes('hand')) return 'hand';
    if (use.includes('mouth') || use === 'kiss') return 'mouth';
    if (use.includes('penis')) return 'penis';
    if (use === 'facesit') return V.mouthstate === 'anal' ? 'anus' : 'vagina';
    if (use.includes('vagina')) return 'vagina';
    if (use.includes('anus')) return 'anus';
  }

  // 只在检定通过后换位。
  public move(action: Request, target: number): boolean {
    const [source, part] = requests[action];
    if (source === 'player' || source === 'npc') {
      this.releasePart('penis', target);
      return source === 'player' ? this.doublePenetration.canJoinPlayer(target, part) : penisAvailable(target);
    }
    const occupied = this.occupiedBy(part);
    if (occupied && occupied !== source) this.releasePart(occupied, target);
    this.releasePart(source, target);
    return !V[`${part}use`];
  }

  public releasePart(source: Source, target: number): void {
    const npc = V.NPCList[target];
    for (const part of ['mouth', 'chest', 'thigh', 'bottom', 'penis', 'vagina', 'anus'] as const) {
      if (this.owner(part) === target && this.occupiedBy(part) === source) this.clear(part);
    }
    switch (source) {
      case 'hand':
        if (npc.lefthand !== 'none') npc.lefthand = 0;
        if (npc.righthand !== 'none') npc.righthand = 0;
        return;
      case 'mouth':
        npc.mouth = 0;
        npc.location.head = 0;
        return;
      case 'penis':
        if (this.doublePenetration.isPartner(target)) this.doublePenetration.clear();
        this.leavePair('vagina', target);
        this.leavePair('anus', target);
        npc.penis = 0;
        break;
      case 'vagina':
        npc.vagina = 0;
        break;
      case 'anus':
        if (String(npc.vagina).includes('otheranus')) npc.vagina = 0;
        if (String(npc.penis).includes('otheranus')) npc.penis = 0;
        break;
    }
    if ([0, 'none'].includes(npc.penis) && [0, 'none'].includes(npc.vagina)) npc.location.genitals = 0;
  }

  private leavePair(part: PenisDestination, target: number): void {
    if (V[`${part}use`] !== 'penisdouble') return;
    const primary = V[`${part}target`];
    const secondary = V[`${part}doubletarget`];
    if (target !== primary && target !== secondary) return;
    const remaining = target === primary ? secondary : primary;
    V[`${part}target`] = remaining;
    V[`${part}doubletarget`] = undefined;
    V[`${part}use`] = 'penis';
    V[`${part}state`] = String(V[`${part}state`]).replace('double', '');
    const npc = activeNPC(remaining);
    if (npc) npc.penis = String(npc.penis).replace('double', '');
  }

  private clear(part: Part): void {
    if (part === 'bottom') V.Breakthroughs.promiscuity.bottom_target = null;
    V[`${part}use`] = 0;
    V[`${part}state`] = 0;
    V[`${part}actiondefault`] = 'rest';
  }
}
