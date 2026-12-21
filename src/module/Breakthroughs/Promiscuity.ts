import { activeNPC, hasPenis, penisAvailable } from './Promiscuity/Target';
import Grip from './Promiscuity/Grip';
import NPCDoublePenetration, { type NPCDoubleOrifice as PenisDestination } from './Promiscuity/NPCDoublePenetration';
import type Breakthroughs from '../Breakthroughs';

export type GuideDestination = `${'player' | 'NPC'}-${PenisDestination}`;

type PromiscuityAction =
  | 'hand-vagina'
  | 'hand-penis'
  | 'hand-anus'
  | 'mouth-kiss'
  | 'mouth-chest'
  | 'mouth-thigh'
  | 'mouth-bottom'
  | 'mouth-vagina'
  | 'mouth-penis'
  | 'mouth-anus'
  | 'offer-penis-to-mouth'
  | 'offer-vagina-to-mouth'
  | 'offer-anus-to-mouth'
  | 'penetrate-vagina'
  | 'penetrate-anus'
  | 'offer-vagina-to-penis'
  | 'offer-anus-to-penis';

class Promiscuity {
  public readonly hasPenis = hasPenis;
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
    const npc = V.NPCList[target];
    if (!this.canAct(target) || !hasPenis(target) || npc.penis === 'clothed' || npc.chastity.penis.includes('chastity')) return false;
    const part = destination.endsWith('vagina') ? 'vagina' : 'anus';
    if (destination.startsWith('NPC-')) return this.doublePenetration.canJoinNPC(target, part);
    if (V[`${part}use`] === 'penis') return this.doublePenetration.canInvite(target, part);
    return !playerChastity(part) && this.canAsk(`penetrate-${part}`, target);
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

  // PC 已对准当前 NPC 的一个穴位时，可以主动移向同一人的另一个穴位。
  public canSwitch(destination: PenisDestination, target: number): boolean {
    const npc = activeNPC(target);
    if (V.position === 'stalk' || !npc || V.penistarget !== target || window.playerChastity('penis')) return false;

    if (destination === 'vagina') {
      if (npc.chastity.vagina.includes('chastity')) return false;
      if (!this.doublePenetration.stage('anus')) return false;
      return npc.vagina === 0 || (typeof npc.vagina === 'string' && npc.vagina.includes('otheranus'));
    }

    if (!V.settings.analEnabled || npc.chastity.anus.includes('chastity') || !this.doublePenetration.stage('vagina')) return false;
    const anusOccupied = [npc.penis, npc.vagina].some(value => typeof value === 'string' && value.includes('otheranus'));
    const vaginaOccupiedByPlayer = ['penisentrance', 'penisimminent', 'penis'].includes(String(npc.vagina));
    return !anusOccupied && (npc.penis === 0 || vaginaOccupiedByPlayer);
  }

  // 先释放旧穴位，再交给原版 penistovagina/penistoanus 效果完成新姿势及技能检定。
  public switchTo(destination: PenisDestination, target: number): boolean {
    if (!this.canSwitch(destination, target)) return false;
    if (destination === 'vagina') this.releaseAnus(target);
    else this.releaseVagina(target);
    return this.canDirect(destination === 'vagina' ? 'offer-vagina-to-penis' : 'offer-anus-to-penis', target);
  }

  // 动作栏绘制与回合结算共用占用规则，避免覆盖另一名 NPC 正在使用的部位。
  public canDirect(action: PromiscuityAction, target: number): boolean {
    const npc = activeNPC(target);
    if (V.position === 'stalk' || !npc) return false;
    if (action.includes('anus') && !V.settings.analEnabled) return false;
    if (action.endsWith('-to-penis') && (V.penisstate === 'clothed' || window.playerChastity('penis'))) return false;

    const handAvailable = npc.lefthand === 0 || npc.righthand === 0;
    const mouthAvailable = npc.mouth === 0;
    switch (action) {
      case 'hand-vagina':
        return handAvailable && !!V.player.vaginaExist && !V.vaginause;
      case 'hand-penis':
        return handAvailable && !!V.player.penisExist && !V.penisuse;
      case 'hand-anus':
        return handAvailable && !V.anususe;
      case 'mouth-kiss':
        return mouthAvailable && !V.mouthuse;
      case 'mouth-chest':
        return mouthAvailable && !V.chestuse;
      case 'mouth-thigh':
        return mouthAvailable && !V.thighuse;
      case 'mouth-bottom':
        return mouthAvailable && !V.bottomuse;
      case 'mouth-vagina':
        return mouthAvailable && !!V.player.vaginaExist && !V.vaginause;
      case 'mouth-penis':
        return mouthAvailable && !!V.player.penisExist && !V.penisuse;
      case 'mouth-anus':
        return mouthAvailable && !V.anususe;
      case 'offer-penis-to-mouth':
        return !V.mouthuse && this.penisAvailable(target);
      case 'offer-vagina-to-mouth':
        return !V.mouthuse && npc.vagina === 0;
      case 'offer-anus-to-mouth':
        return !V.mouthuse && this.anusAvailable(target) && npc.vagina === 0;
      case 'penetrate-vagina':
        return !!V.player.vaginaExist && !V.vaginause && this.penisAvailable(target);
      case 'penetrate-anus':
        return !V.anususe && this.penisAvailable(target);
      case 'offer-vagina-to-penis':
        return !!V.player.penisExist && !V.penisuse && npc.vagina === 0;
      case 'offer-anus-to-penis':
        return !!V.player.penisExist && !V.penisuse && this.anusAvailable(target);
    }
  }

  // Ask 可以把同一名 NPC 从旧动作移到新动作，这里只检查身体条件与目标位置，不要求其当前部位空闲。
  public canAsk(action: PromiscuityAction, target: number): boolean {
    const npc = activeNPC(target);
    if (V.position === 'stalk' || !npc) return false;
    if (action.includes('anus') && !V.settings.analEnabled) return false;
    if (action.startsWith('hand-') && npc.lefthand === 'none' && npc.righthand === 'none') return false;
    if (action.startsWith('mouth-') && npc.mouth === 'none') return false;
    if ((action === 'penetrate-vagina' || action === 'penetrate-anus' || action === 'offer-penis-to-mouth') && (npc.penis === 'clothed' || npc.chastity.penis.includes('chastity'))) return false;
    if (action === 'offer-vagina-to-mouth' && (!V.settings.facesitEnabled || npc.vagina === 'clothed' || npc.chastity.vagina.includes('chastity'))) return false;
    if (action === 'offer-anus-to-mouth' && (!V.settings.analingusGivingEnabled || npc.penis === 'clothed' || npc.vagina === 'clothed' || npc.chastity.anus.includes('chastity'))) return false;

    const destinationAvailable = (part: 'mouth' | 'vagina' | 'penis' | 'anus' | 'chest' | 'thigh' | 'bottom', sameAction: boolean) => {
      if (V[`${part}state`] === 'clothed') return false;
      const use = V[`${part}use`];
      return !use || ((part === 'bottom' ? V.Breakthroughs.promiscuity.bottom_target : V[`${part}target`]) === target && !sameAction);
    };
    const hasVagina = npc.vagina !== 'none';

    switch (action) {
      case 'hand-vagina':
        return !!V.player.vaginaExist && destinationAvailable('vagina', V.vaginause === 1 || String(V.vaginause).includes('hand'));
      case 'hand-penis':
        return !!V.player.penisExist && destinationAvailable('penis', V.penisuse === 1 || String(V.penisuse).includes('hand'));
      case 'hand-anus':
        return destinationAvailable('anus', String(V.anususe).includes('hand'));
      case 'mouth-kiss':
        return destinationAvailable('mouth', V.mouthuse === 'kiss');
      case 'mouth-chest':
        return destinationAvailable('chest', V.chestuse === 'mouth');
      case 'mouth-thigh':
        return destinationAvailable('thigh', V.thighuse === 'mouth');
      case 'mouth-bottom':
        return destinationAvailable('bottom', V.bottomuse === 'mouth');
      case 'mouth-vagina':
        return !!V.player.vaginaExist && destinationAvailable('vagina', V.vaginause === 'othermouth');
      case 'mouth-penis':
        return !!V.player.penisExist && destinationAvailable('penis', V.penisuse === 'othermouth');
      case 'mouth-anus':
        return destinationAvailable('anus', V.anususe === 'othermouth');
      case 'offer-penis-to-mouth':
        return destinationAvailable('mouth', V.mouthuse === 'penis') && this.hasPenis(target);
      case 'offer-vagina-to-mouth':
        return destinationAvailable('mouth', V.mouthuse === 'facesit' && V.mouthstate === 'vagina') && hasVagina;
      case 'offer-anus-to-mouth':
        return destinationAvailable('mouth', V.mouthuse === 'facesit' && V.mouthstate === 'anal') && (npc.vagina === 0 || String(npc.vagina).includes('otheranus'));
      case 'penetrate-vagina':
        return !!V.player.vaginaExist && destinationAvailable('vagina', String(V.vaginause).includes('penis')) && this.hasPenis(target);
      case 'penetrate-anus':
        return destinationAvailable('anus', String(V.anususe).includes('penis')) && this.hasPenis(target);
      case 'offer-vagina-to-penis':
      case 'offer-anus-to-penis':
        return this.canDirect(action, target);
    }
  }

  // Ask 成功后才换位：先收回 NPC 要用的部位，再解除他对目标位置的旧占用。
  public move(action: PromiscuityAction, target: number): boolean {
    if (!this.canAsk(action, target)) return false;
    if (action.includes('hand-')) this.releaseHands(target);
    else if (action.includes('mouth-')) this.releaseMouth(target);
    else if (action === 'offer-vagina-to-mouth') this.releaseVagina(target);
    else if (action === 'offer-anus-to-mouth') this.releaseAnus(target);
    else this.releasePenis(target);
    this.releaseDestination(action, target);
    return this.canDirect(action, target);
  }

  private releaseDestination(action: PromiscuityAction, target: number): void {
    const part = action === 'mouth-kiss' ? 'mouth' : action.split('-').at(-1)!;
    if ((part === 'bottom' ? V.Breakthroughs.promiscuity.bottom_target : V[`${part}target`]) !== target) return;
    const use = String(V[`${part}use`]);
    if (use === '1' || use.includes('hand')) this.releaseHands(target);
    else if (use.includes('mouth') || use === 'kiss') this.releaseMouth(target);
    else if (use.includes('penis')) this.releasePenis(target);
    else if (use === 'facesit') {
      if (V.mouthstate === 'anal') this.releaseAnus(target);
      else this.releaseVagina(target);
    } else if (use.includes('vagina')) this.releaseVagina(target);
    else if (use.includes('anus')) this.releaseAnus(target);
  }

  public releasePenis(target: number): void {
    const npc = activeNPC(target);
    if (!npc) return;

    if (this.doublePenetration.isPartner(target)) this.doublePenetration.clear();
    if (V.mouthuse === 'penis' && V.mouthtarget === target) this.clear('mouth');
    if (V.penisuse === 'otherpenis' && V.penistarget === target) this.clear('penis');
    this.release('vagina', target);
    this.release('anus', target);
    npc.penis = 0;
    this.resetGenitals(target);
  }

  private releaseHands(target: number): void {
    const npc = activeNPC(target);
    if (!npc) return;
    if (V.vaginatarget === target && (V.vaginause === 1 || String(V.vaginause).includes('hand'))) this.clear('vagina');
    if (V.penistarget === target && (V.penisuse === 1 || String(V.penisuse).includes('hand'))) this.clear('penis');
    if (V.anustarget === target && String(V.anususe).includes('hand')) this.clear('anus');
    if (V.mouthtarget === target && ['lefthand', 'righthand'].includes(String(V.mouthuse))) this.clear('mouth');
    npc.lefthand = 0;
    npc.righthand = 0;
  }

  private releaseMouth(target: number): void {
    const npc = activeNPC(target);
    if (!npc) return;
    if (V.mouthtarget === target && V.mouthuse === 'kiss') this.clear('mouth');
    if (V.vaginatarget === target && V.vaginause === 'othermouth') this.clear('vagina');
    if (V.penistarget === target && V.penisuse === 'othermouth') this.clear('penis');
    if (V.anustarget === target && V.anususe === 'othermouth') this.clear('anus');
    if (V.chesttarget === target && V.chestuse === 'mouth') this.clear('chest');
    if (V.thightarget === target && V.thighuse === 'mouth') this.clear('thigh');
    if (V.Breakthroughs.promiscuity.bottom_target === target && V.bottomuse === 'mouth') this.clear('bottom');
    npc.mouth = 0;
    npc.location.head = 0;
  }

  private releaseVagina(target: number): void {
    const npc = activeNPC(target);
    if (!npc) return;
    if (V.mouthtarget === target && V.mouthuse === 'facesit' && V.mouthstate === 'vagina') this.clear('mouth');
    if (V.penistarget === target && V.penisuse === 'othervagina') this.clear('penis');
    if (V.vaginatarget === target && V.vaginause === 'othervagina') this.clear('vagina');
    npc.vagina = 0;
    this.resetGenitals(target);
  }

  private releaseAnus(target: number): void {
    const npc = activeNPC(target);
    if (!npc) return;
    if (V.mouthtarget === target && V.mouthuse === 'facesit' && V.mouthstate === 'anal') this.clear('mouth');
    if (V.penistarget === target && V.penisuse === 'otheranus') this.clear('penis');
    if (typeof npc.vagina === 'string' && npc.vagina.includes('otheranus')) npc.vagina = 0;
    if (typeof npc.penis === 'string' && npc.penis.includes('otheranus')) npc.penis = 0;
    this.resetGenitals(target);
  }

  private resetGenitals(target: number): void {
    const npc = activeNPC(target);
    if (!npc || ![0, 'none'].includes(npc.penis) || ![0, 'none'].includes(npc.vagina)) return;
    npc.location.genitals = 0;
  }

  private release(part: PenisDestination, target: number): void {
    const use = V[`${part}use`];
    const primary = V[`${part}target`];
    if (use === 'penis' && primary === target) return this.clear(part);
    if (use !== 'penisdouble') return;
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

  private clear(part: 'mouth' | 'vagina' | 'penis' | 'anus' | 'chest' | 'thigh' | 'bottom'): void {
    if (part === 'bottom') V.Breakthroughs.promiscuity.bottom_target = null;
    V[`${part}use`] = 0;
    V[`${part}state`] = 0;
    V[`${part}actiondefault`] = 'rest';
  }
}

export default Promiscuity;
