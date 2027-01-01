import vampirePreview from './Vampire/Debug';
import preview from '@/assets/MoreTransformations/debug.json';
import Debug from '../DeadwoodReblooms/Debug';
import type MoreTransformations from '../MoreTransformations';

const scenes =
  /^(?:Mirror$|Riding School Lesson(?: Grab| Eat)?$|Rocks (?:Pool|Dive|Up|Diamond)$|Churchyard|Island$|Pirate (?:Deck|End|Zephyr|Zephyr Island Ask|Smuggler Entrance(?: [234])?)$|Smuggler Pub Zephyr$|Deadwood Reblooms (?:Raven|Coin|Ghost Ship|Coldmoon Harbour|Pirate Raid|Tsukihan))/;
const trials: Record<string, RegExp> = {
  moonlit: /^Beach$/,
  restless: /^(?:Bedroom|Bed|Sleep.*)$/,
  loft: /^Orphanage Loft Bay Window(?: Preen)?$/,
  herd: /^Livestock (?:Field|Barn) Horse(?: Brush| Help)?$/,
  bridle: /^Livestock Field Bridle(?: Nuzzle| Kick)?$/,
  net: /^(?:Deadwood Reblooms Whale Net Preview|Sea)$/,
  mason: /^(?:Lake Mason(?: Greet)?|Deadwood Reblooms Lake Mason (?:Swim|Rest))$/
};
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
    Debug.journal('MoreTransformations', { MoreTransformations: sample });
  }

  public prepare(scene: string): string {
    Debug.stop();
    const blood = scene.startsWith('vampire') && scene !== 'vampire' && scene !== 'vampireAngel';
    const night = scene === 'moonlit' || scene === 'restless';
    const guard = scene === 'guard' || scene === 'guardZephyr';
    Debug.isolate(
      'MoreTransformations',
      blood
        ? /^(?:Deadwood Reblooms Vampire |Robin Options$|Temple Sydney$|Manor Kylar$|Moor$|Castle$|Bedroom$|Kitchen$|Mirror$|Temple Mass|Hospital Foyer$|Farm Work$|Temple Pray$|Temple Jordan$|Temple$)/
        : (trials[scene] ?? scenes),
      blood || night || guard ? undefined : preview.variables,
      blood ? [...preview.npcs, 'Robin', 'Sydney', 'Kylar'] : preview.npcs
    );
    V.MoreTransformations = clone(this.forms.defaults);
    const { shrine, raven, treasure, harbour } = V.MoreTransformations;
    const tf = maplebirch.char.transformation;
    maplebirch.npc.Transformation.clear('Zephyr', 'undead');
    for (const id of [...animals, 'undead', 'vampire']) tf.setTransform(id, 0);
    V.settings.transformAnimalEnabled = true;
    Object.assign(V, { leftarm: 0, rightarm: 0, stress: 0, tiredness: 0, underwater: 0, oxygen: V.oxygenmax, foresthunt: 0, eventskip: 1 });
    if (blood) return vampirePreview(this.forms.vampire, scene);
    if (scene === 'moonlit') {
      Debug.date(Time.nextMoonPhase('full').addHours(23));
      Weather.FogGeneration.setFog(0);
    } else if (scene === 'moon') {
      const day = Time.days;
      Debug.date(new DateTime(Time.year, Time.month, Time.date.lastDayOfMonth, 23, 59, 56));
      V.saveDetails.exported.days += Time.days - day;
    } else if (scene === 'harvest') {
      Debug.date(new DateTime(Time.year, 9, 12, 16, 10));
    } else {
      Time.setTime(scene === 'shrine' ? 14 : scene === 'restless' ? 23 : 11, 0);
      Weather.set('clear', true, 180);
    }
    if (animals.includes(scene)) {
      tf.setTransform(scene, 6);
      return 'Mirror';
    }
    if (night || scene === 'traits' || scene === 'curse') {
      Object.assign(treasure, { found: true, bound: true, coins: 1 });
      tf.setTransform('undead', 1);
    }
    if (night) {
      V.worn.face = clone(setup.clothes.face[0]);
      V.tiredness = C.tiredness.max / 2;
      V.nightmares = 0;
      const resolve = maplebirch.get('Resolve');
      if (resolve) {
        Object.assign(V.Resolve, resolve.defaults, { satiety: 60, hydration: 45 });
        V.foodstuff.apple.amount = V.foodstuff.lemonade.amount = 3;
      }
      return scene === 'moonlit' ? 'Beach' : 'Bedroom';
    }
    if (scene === 'vampire' || scene === 'vampireAngel' || scene === 'chimera') {
      const parts = V.transformationParts;
      const angel = scene === 'vampireAngel';
      Object.assign(V, { specialTransform: 1, demon: angel ? 0 : 6, angel: angel ? 6 : 0, fallenangel: 0, possessed: 0, mirrorMenu: 'transformation' });
      parts.fallenAngel.halo = parts.fallenAngel.wings = 'disabled';
      parts.angel.halo = parts.angel.wings = angel ? 'default' : 'disabled';
      parts.demon.horns = parts.demon.wings = angel ? 'disabled' : 'default';
      if (scene !== 'chimera') {
        tf.setTransform('vampire', 4);
        this.forms.vampire.blood = 850;
        V.makeup.eyelenses.left = V.makeup.eyelenses.right = 0;
        Object.assign(parts.vampire, { left_eye: 'hidden', right_eye: 'default', fangs: 'default', wings: 'default' });
        if (isTransformationPartEnabled('bird', 'wings')) parts.bird.wings = 'hidden';
        V.chimera[angel ? 'angelvampire' : 'demonvampire'].wings = true;
      } else {
        tf.setTransform('horse', 6);
        tf.setTransform('raven', 6);
        Object.assign(V, { physicalTransform: 1, harpy: 6 });
        parts.demon.tail = 'default';
        parts.bird.wings = parts.raven.tail = 'hidden';
        for (const name of ['cat', 'cow', 'wolf', 'fox']) V.chimera['demon' + name].tail = false;
        V.chimera.demonraven.wings = V.chimera.demonhorse.tail = true;
      }
      return 'Mirror';
    }
    switch (scene) {
      case 'traits':
        tf.setTransform('vampire', 6);
        this.forms.vampire.blood = 850;
        for (const id of animals) tf.setTransform(id, 6);
        Object.assign(V, { fox: 6, angel: 6, fallenangel: 4 });
        shrine.harvests = 3;
        return 'Mirror';
      case 'lesson':
        Object.assign(V, { location: 'riding_school', riding_lesson: 3, steed: 'mare' });
        return 'Riding School Lesson Grab';
      case 'herd':
      case 'bridle':
        Object.assign(V, { location: 'farm', bus: 'livestock' });
        tf.setTransform('horse', 4);
        V.transformationParts.horse.ears = 'default';
        if (scene === 'bridle') {
          V.livestock.obey = 65;
          maplebirch.SugarCube.Wikifier.wikifyEval('<<npc Remy>><<person1>>');
          return 'Livestock Field Bridle';
        }
        Object.assign(V.livestock.horse, { reputation: 2, rescued: true });
        V.daily.livestock.horses_satisfied = 6;
        return 'Livestock Field Horse';
      case 'net':
      case 'mason':
        tf.setTransform('whale', 3);
        V.swimmingskill = 350;
        if (scene === 'mason') {
          V.location = 'lake';
          Object.assign(C.npc.Mason, { init: 1, state: 'active', love: 20 });
          Memories.Mason.add('toldPcAboutPond');
          return 'Lake Mason';
        }
        Object.assign(V, { location: 'sea', sea: 60, outside: 1 });
        return 'Deadwood Reblooms Whale Net Preview';
      case 'pool':
        V.swimmingskill = Math.max(300, V.swimmingskill);
        V.passagePrev = 'Rocks';
        return 'Rocks Pool';
      case 'loft':
        maplebirch.SugarCube.Wikifier.wikifyEval('<<bird_init>>');
        Object.assign(V, { location: 'home', loft_gh: 3, harpy: 0, plucked: 0 });
        delete V.daily.birdSelfPreen;
        tf.setTransform('raven', 6);
        V.transformationParts.bird.wings = 'disabled';
        V.transformationParts.raven.wings = 'default';
        return 'Orphanage Loft Bay Window';
      case 'feed':
      case 'letter': {
        raven.met = true;
        raven.origin = 'Churchyard';
        shrine.feeds = scene === 'letter' ? 3 : 0;
        const orchard = maplebirch.get('Countryside')?.orchard;
        if (scene === 'feed' && orchard) {
          const amount = orchard.contracts.quantities[0];
          orchard.state.contract_day = Time.days;
          orchard.state.farm_contract = { type: 'apple', amount, ...orchard.contracts.quote('apple', amount)!, deadline: Time.days + 1, status: 'pending' };
          V.foodstuff.apple.amount = amount;
          V.foodstuff.blackberry.amount = V.foodstuff.strawberry.amount = 0;
          V.foodstuff.blueberry.amount = 1;
        } else V.foodstuff.apple.amount = 3;
        return 'Churchyard';
      }
      case 'shrine':
      case 'harvest':
      case 'lake':
      case 'appearance': {
        V.location = 'forest_raven_shrine';
        raven.met = true;
        shrine.feeds = shrine.stage = 3;
        if (scene === 'shrine') return 'Deadwood Reblooms Raven Shrine';
        Object.assign(C.npc.Tsukihan, { init: 1, state: 'active', love: 20 });
        if (scene === 'lake') {
          Memories.IvoryWraith.add('foundUnderwaterPrison');
          maplebirch.npc.memory('Tsukihan').delete('deadwood-reblooms:lake');
          Object.assign(shrine, { scene: 'talk', topic: 'shrine', talk: this.forms.day });
          return 'Deadwood Reblooms Raven Shrine Talk';
        }
        if (scene === 'appearance') {
          tf.setTransform('raven', 4);
          V.plucked = 0;
          V.transformationParts.raven.tail = 'default';
          V.transformationParts.bird.tail = 'disabled';
          Object.assign(shrine, { scene: 'talk', topic: 'feathers', talk: this.forms.day });
          return 'Deadwood Reblooms Raven Shrine Talk';
        }
        const orchard = maplebirch.get('Countryside')?.orchard;
        if (orchard) {
          orchard.state.unlocked.shrine = false;
          orchard.state.shrine.fill(null);
          orchard.unlock('shrine', true);
          Object.assign(orchard.state.shrine[0]!, { species: 'pear', growth: orchard.fruit.pear.mature_days, fruit: [{ type: 'pear', amount: 4 }] });
        }
        Object.assign(shrine.wish, { kind: 'harvest', count: 1, day: this.forms.day, status: 'pending', shared: true });
        return 'Deadwood Reblooms Raven Shrine Garden';
      }
      case 'moon': {
        V.swimmingskill = Math.max(500, V.swimmingskill);
        Object.assign(harbour.zephyr, { stage: 2, fee: 8000 });
        harbour.voice = true;
        return 'Deadwood Reblooms Coldmoon Harbour';
      }
      case 'harbour':
        return 'Deadwood Reblooms Coldmoon Harbour';
      case 'fog':
      case 'overboard':
      case 'elin':
      case 'cargo':
      case 'voyage':
      case 'recall':
      case 'raid':
        Object.assign(V, { location: 'pirate_ship', pirate_rank: 1, pirate_status: 1 });
        C.npc.Zephyr.init = 1;
        if (scene === 'fog' || scene === 'overboard' || scene === 'elin') {
          harbour.ship = 'harbour';
          if (scene === 'fog') Memories.Zephyr.delete('watchedPossessedPcJumpOverboard');
          else if (scene === 'overboard') Memories.Zephyr.add('watchedPossessedPcJumpOverboard');
          else {
            Object.assign(harbour.zephyr, { stage: 4, memorial: 'spoken' });
            V.museumAntiques!.antiques.antiquebrasscrewtag = 'found';
            maplebirch.npc.memory('Zephyr').delete('deadwood-reblooms:elin');
          }
          return 'Pirate Zephyr';
        }
        if (scene === 'cargo') {
          harbour.ship = 'harbour';
          Object.assign(harbour.zephyr, { stage: 3, fee: 12000 });
          return 'Pirate Zephyr';
        }
        if (scene === 'recall') {
          Object.assign(treasure, { found: true, bound: true, coins: 1, zephyr_coins: 1, crew_coins: 2, shortcut: true, guardian: 'cleared' });
          tf.setTransform('undead', 1);
          maplebirch.npc.Transformation.set('Zephyr', 'undead', 1);
          return 'Pirate Zephyr';
        }
        if (scene === 'raid') {
          Time.setTime(23, 58);
          Object.assign(harbour.raid, { stage: 'choice', approach: 'bell', day: Math.floor(Time.days), encounters: 1 });
          return 'Deadwood Reblooms Pirate Raid';
        }
        maplebirch.npc.memory('Zephyr').delete('deadwood-reblooms:landing');
        Object.assign(treasure, { found: true, shortcut: true, guardian: 'cleared', voyage: 'cave' });
        V.pirate_journey = 1;
        return 'Pirate Deck';
      case 'capture':
        harbour.scene = 'captured';
        return 'Deadwood Reblooms Ghost Ship Capture';
      case 'hold':
        Time.setTime(23, 55);
        harbour.ship = 'harbour';
        Object.assign(V, { swimmingskill: 350, athletics: 350, skulduggery: 500 });
        Object.assign(harbour.captivity, { active: true, origin: 'ship', started: Time.date.timeStamp, watched: true, supplies: 3 });
        return 'Deadwood Reblooms Ghost Ship Hold';
      case 'guard':
      case 'guardZephyr':
      case 'cave':
      case 'vault':
      case 'curse':
        if (!V.island?.home) maplebirch.SugarCube.Wikifier.wikifyEval("<<island_init>><<set $island.home to 'rocky_hillock'>>");
        treasure.found = true;
        treasure.torch = 75;
        if (guard) {
          V.location = 'island';
          treasure.room = 'writing';
          if (scene === 'guardZephyr') {
            Object.assign(C.npc.Zephyr, { init: 1, love: 20 });
            Object.assign(V, { pirate_rank: 1, pirate_journey: 1 });
            Object.assign(treasure, { together: true, voyage: 'cave' });
          }
          maplebirch.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-coin-cave-combat-start>>');
          Object.assign(V, { pain: 120, willpowerpain: 0 });
          return 'Deadwood Reblooms Coin Cave Fight';
        }
        if (scene !== 'cave') Object.assign(treasure, { room: 'vault', guardian: 'cleared', shortcut: true, visited: ['vault'] });
        return 'Deadwood Reblooms Coin Cave';
      default:
        return 'Mirror';
    }
  }
}
