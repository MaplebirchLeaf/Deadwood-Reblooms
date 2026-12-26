import Debug from '../DeadwoodReblooms/Debug';
import type MoreTransformations from '../MoreTransformations';

const scenes = /^(?:Mirror$|Riding School Lesson|Rocks Pool|Churchyard|Deadwood Reblooms (?:Raven|Coin|Ghost Ship|Coldmoon Harbour|Pirate Raid|Tsukihan))/;
const animals = ['horse', 'whale', 'raven'];

export default class TransformationDebug {
  public constructor(private readonly forms: MoreTransformations) {}

  public journal(): void {
    const sample = clone(this.forms.defaults);
    sample.shrine.stage = 1;
    sample.harbour.zephyr.stage = 2;
    sample.harbour.raid.stage = 'choice';
    Object.assign(sample.harbour.captivity, { active: true, watched: true, supplies: 2 });
    Object.assign(sample.treasure, { found: true, bound: true, inscription: true, coins: 2, museum_coins: 1, zephyr_coins: 1, crew_coins: 2 });
    Debug.journal('<<deadwood-reblooms-exploration-journal>>', { MoreTransformations: sample });
  }

  public prepare(scene: string): string {
    Debug.stop();
    Debug.isolate(
      'MoreTransformations',
      scenes,
      [
        'MoreTransformations',
        'maplebirch',
        'transformationParts',
        'foodstuff',
        'museumAntiques',
        'museumAntiqueJournalHints',
        'island',
        'swimmingskill',
        'awareness',
        'saveDetails',
        'water',
        'underwater',
        'oxygen',
        'tiredness',
        'stress',
        'pain',
        'foresthunt',
        'eventskip',
        'fox',
        'angel',
        'fallenangel'
      ],
      ['Tsukihan', 'Zephyr']
    );
    V.MoreTransformations = clone(this.forms.defaults);
    const { shrine, raven, treasure, harbour } = V.MoreTransformations;
    const tf = maplebirch.char.transformation;
    for (const id of [...animals, 'undead']) tf.setTransform(id, 0);
    Object.assign(V, { stress: 0, tiredness: 0, underwater: 0, oxygen: V.oxygenmax, foresthunt: 0, eventskip: 1 });
    Time.setTime(scene === 'hold' ? 23 : scene === 'shrine' ? 14 : 11, 0);
    Weather.set('clear', true, 180);
    if (animals.includes(scene)) {
      tf.setTransform(scene, 6);
      return 'Mirror';
    }
    if (scene === 'traits' || scene === 'curse') {
      Object.assign(treasure, { found: true, bound: true, coins: 1 });
      tf.setTransform('undead', 1);
    }
    switch (scene) {
      case 'traits':
        for (const id of animals) tf.setTransform(id, 6);
        Object.assign(V, { fox: 6, angel: 6, fallenangel: 4 });
        shrine.harvests = 3;
        return 'Mirror';
      case 'lesson':
        V.location = 'riding_school';
        return 'Riding School Lesson Grab';
      case 'pool':
        V.swimmingskill = Math.max(300, V.swimmingskill);
        V.passagePrev = 'Rocks';
        return 'Rocks Pool';
      case 'feed':
      case 'letter':
        raven.met = true;
        raven.origin = 'Churchyard';
        shrine.feeds = scene === 'letter' ? 3 : 0;
        V.foodstuff.apple.amount = Math.max(3, V.foodstuff.apple.amount);
        return 'Churchyard';
      case 'shrine':
        V.location = 'forest_raven_shrine';
        raven.met = true;
        shrine.feeds = shrine.stage = 3;
        return 'Deadwood Reblooms Raven Shrine';
      case 'moon': {
        const day = Time.days;
        Time.setDate(new DateTime(Time.year, Time.month, Time.date.lastDayOfMonth));
        Time.setTime(23, 55);
        V.saveDetails.exported.days += Time.days - day;
        V.awareness = Math.max(200, V.awareness);
        V.swimmingskill = Math.max(500, V.swimmingskill);
        Object.assign(harbour.zephyr, { stage: 2, fee: 8000 });
        harbour.voice = true;
        return 'Deadwood Reblooms Coldmoon Harbour';
      }
      case 'harbour':
        return 'Deadwood Reblooms Coldmoon Harbour';
      case 'hold':
        V.swimmingskill = Math.max(300, V.swimmingskill);
        Object.assign(harbour.captivity, { active: true, origin: 'ship', started: Time.date.timeStamp, watched: true, supplies: 3 });
        return 'Deadwood Reblooms Ghost Ship Hold';
      case 'cave':
      case 'vault':
      case 'curse':
        treasure.found = true;
        treasure.torch = 75;
        if (scene !== 'cave') Object.assign(treasure, { room: 'vault', guardian: 'cleared', shortcut: true, visited: ['vault'] });
        return 'Deadwood Reblooms Coin Cave';
      default:
        return 'Mirror';
    }
  }

  public register(): void {
    const launch = (scene: string) => `<<deadwood-reblooms-debug-transformation '${scene}'>>`;
    Debug.register('MoreTransformations', {
      title: ['More Transformations', '更多转化'],
      journal: "<<run maplebirch.get('MoreTransformations').debug.journal()>>",
      traits: launch('traits'),
      tests: [
        ['Horse · Riding lesson', '马 · 骑术课的果子', launch('lesson')],
        ['Horse · Mirror', '马 · 镜前查看', launch('horse')],
        ['Whale · Rock pool', '鲸 · 岩池漂浮', launch('pool')],
        ['Whale · Mirror', '鲸 · 镜前查看', launch('whale')],
        ['Raven · Feed the flock', '渡鸦 · 喂食', launch('feed')],
        ['Raven · The letter', '渡鸦 · 捎信', launch('letter')],
        ['Raven · Mirror', '渡鸦 · 镜前查看', launch('raven')],
        ['Darkfeather Shrine', '黯羽神社', launch('shrine')],
        ['Coldmoon Harbour', '寒月港湾', launch('harbour')],
        ['Coldmoon Harbour · Blood moon', '寒月港湾 · 血月潜水', launch('moon')],
        ['Ghost ship · Escape', '鬼船 · 逃生', launch('hold')],
        ['Coin cavern · Entrance', '金币洞窟 · 入口', launch('cave')],
        ['Coin cavern · Stone coffer', '金币洞窟 · 石箱', launch('vault')],
        ['Undead · Return the gold', '亡灵 · 归还金币', launch('curse')]
      ]
    });
  }
}
