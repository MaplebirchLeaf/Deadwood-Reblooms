import type MoreTransformations from '../MoreTransformations';
import message from '@/assets/MoreTransformations/raven.yaml';
import Animal from './Animal';
import Appearance from './Raven/Appearance';

export interface RavenState {
  met: boolean;
  searched: number;
  fed: number;
  called: number;
  preened: number;
  origin: string;
  action: string;
  disparaged: number;
}

export default class Raven extends Animal {
  constructor(private readonly forms: MoreTransformations) {
    super('raven', message, () => V.worn.neck.name !== 'raven feather necklace', {
      parts: [
        { name: 'eyes', tfRequired: 2, label: () => lanSwitch('Eyes', '眼睛') },
        { name: 'plumage', tfRequired: 4, label: () => lanSwitch('Plumage', '覆羽') },
        { name: 'tail', tfRequired: 4, label: () => lanSwitch('Tail', '尾羽') },
        { name: 'wings', tfRequired: 6, label: () => lanSwitch('Wings', '羽翼') }
      ],

      traits: [
        { name: 'sharpEyes', tfRequired: 2 },
        { name: 'ravenFeathers', tfRequired: 4 }
      ],

      chimeras: Appearance.wings.map(({ type, id, label: [en, cn] }) => ({ name: id, part: 'wings', sources: ['raven', type], label: () => lanSwitch(en, cn) })),

      pre: Appearance.pre,
      post: Appearance.restore,

      layers: () =>
        Appearance.layers('main', {
          bird_eyes: 'eyes',
          bird_plumage: 'plumage',
          bird_tail: 'tail',
          bird_wings_right: 'wings',
          bird_wings_left: 'wings',
          bird_wings_loose: 'wings'
        }),

      translations: {
        raven: { EN: 'Raven', CN: '渡鸦' }
      },
      combat: {
        pre: Appearance.pre,
        layers: () =>
          Appearance.layers('combatMainPc', {
            birdEyes: 'eyes',
            birdPlumage: 'plumage',
            birdTailBack: 'tail',
            birdTailFront: 'tail',
            birdWingsBack: 'wings',
            birdWingsFront: 'wings'
          })
      }
    });
  }

  public readonly visible = Appearance.visible;

  public get flock() {
    return V.MoreTransformations.raven;
  }

  /** 日间鸟群共用每日互动次数，不打断追猎、昏厥或已排定的场景。 */
  public get available(): boolean {
    return (
      ['forest', 'churchyard', 'park'].includes(V.location) &&
      (V.location !== 'park' || (Time.hour >= 7 && Time.hour < 10) || (Time.hour >= 16 && Time.hour < 19)) &&
      V.combat !== 1 &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.frozenValues &&
      !V.possessed &&
      V.foresthunt < 1 &&
      V.stress < V.stressmax &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      Time.dayState !== 'night' &&
      !Weather.bloodMoon
    );
  }

  public get search(): boolean {
    return !this.flock.met && this.flock.searched !== this.forms.day;
  }

  public get origin(): string {
    return V.location === 'park' ? 'Park' : V.location === 'churchyard' ? 'Churchyard' : 'Forest';
  }

  public get letter(): boolean {
    const { stage, feeds } = V.MoreTransformations.shrine;
    return stage === 0 && feeds >= 3 && this.flock.met && !window.pcAreArmsBound('both');
  }

  public get food(): string | undefined {
    if (this.flock.fed === this.forms.day || window.pcAreArmsBound('both')) return;
    const inventory = maplebirch.get('Countryside')?.inventory;
    return ['blackberry', 'strawberry', 'blueberry', 'raspberry', 'gooseberry', 'apple'].find(key => (inventory?.available(key) ?? V.foodstuff[key]?.amount) > 0);
  }

  public get call(): boolean {
    return this.enabled && this.flock.met && this.flock.called !== this.forms.day && !V.daily.no_sing && !V.worn.face.type.includes('gag');
  }

  /** 原版梳翼直接把散落的羽毛放进高塔的巢材。 */
  public get wings(): boolean {
    return this.enabled && !!V.bird.materials && this.visible('wings');
  }

  public get preen(): boolean {
    return this.enabled && this.flock.met && !V.plucked && this.flock.preened !== this.forms.day && this.visible('plumage') && !window.pcAreArmsBound('both');
  }

  public groom(): void {
    this.flock.preened = this.forms.day;
    maplebirch.char.transformation.wikifier('transform', 'raven', 1);
  }

  /** 奖励只在玩家选择动作时结算，正文重绘与读档不会重复增加点数。 */
  public act(action: 'search' | 'visit' | 'follow' | 'feed' | 'call' | 'preen', fruit?: string): boolean {
    if (!this.available) return false;
    const { flock } = this;
    let gain = 0;
    let minutes = 5;
    let cost = '';
    switch (action) {
      case 'search':
        if (!this.search) return false;
        flock.searched = this.forms.day;
        gain = V.location === 'forest' && maplebirch.get('DeadwoodReblooms')!.random.percent() > 75 ? 0 : 5;
        minutes = 15;
        break;
      case 'visit':
        if (!flock.met) return false;
        break;
      case 'follow':
        if (flock.met || V.location !== 'forest') return false;
        gain = 5;
        minutes = 15;
        V.forest = Math.min(100, V.forest + 10);
        break;
      case 'feed': {
        if (!fruit || fruit !== this.food) return false;
        cost = `<<tending_give '${fruit}' -1>>`;
        gain = flock.met ? 2 : 5;
        flock.fed = this.forms.day;
        V.MoreTransformations.shrine.feeds = Math.min(3, V.MoreTransformations.shrine.feeds + 1);
        break;
      }
      case 'call':
        if (!this.call) return false;
        gain = 1;
        minutes = 10;
        flock.called = this.forms.day;
        break;
      case 'preen':
        if (!this.preen) return false;
        this.groom();
        minutes = 10;
        break;
      default:
        return false;
    }
    flock.met ||= action !== 'search' || gain > 0;
    flock.origin = this.origin;
    flock.action = action;
    // 使用原版宏，使转化压制、时间事件和森林追猎计时继续正常结算。
    const source = V.passage;
    const progress = gain && this.enabled ? `<<transform 'raven' ${gain}>>` : '';
    const effect = action === 'preen' ? '<<stress -3>>' : action === 'call' ? '<<tiredness 1>>' : '';
    maplebirch.SugarCube.Wikifier.wikifyEval(`${cost}${progress}<<pass ${minutes}>>${effect}`);
    return V.passage === source;
  }

  /** 只供已核对的击打结算使用，不修改通用 pain 或 violence 宏。 */
  public get armour(): number {
    return V.combat === 1 && isTransformationPartEnabled('traits', 'ravenFeathers') ? 0.85 : 1;
  }

  public get speech(): number {
    return V.combat === 1 && V.maplebirch.transformation.raven.level >= 6 ? 1.25 : 1;
  }

  /** 与原版复合犄角一样按转化阶段解锁，镜子开关只控制外观。 */
  public get omen(): boolean {
    return V.maplebirch.transformation.raven.level >= 6 && V.fallenangel >= 4;
  }

  public get retry(): boolean {
    return this.omen && this.flock.disparaged === 1;
  }
}
