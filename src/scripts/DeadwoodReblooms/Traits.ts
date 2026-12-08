import type { MaplebirchCore } from '@scml-dol-maplebirch/types';
import { MEDICINES } from '../../modules/Resolve/Medicine';

type Trait = Omit<Parameters<MaplebirchCore['tool']['patch']['traits']['add']>[number], 'title'>;

export default function Traits(core: MaplebirchCore): void {
  const source = core.services.addonPlugin.SC2DataManager.getSC2DataInfoAfterPatch().passageDataItems.map.get('Traits')?.content ?? '';
  // 从解锁条件标记原生条目，避免依赖汉化名称，也不重建动态说明、样式和进度条。
  const condition =
    /^([\t ]+)(has:[^\r\n]*(?:\$transformationParts\b|effectiveTransformationLevel\(|\bTransformations\.|\$(?:wolfgirl|cat|cow|harpy|fox|bunny|bear|waterdragon|angel|fallenangel|demon|heterochromia|TF\w+)\b)[^\r\n]*)/gm;
  const matches = [...source.matchAll(condition)].length;
  core.tool.inject({
    widgetPassage: {
      Traits: [
        ...(matches ? [{ srcmatchgroup: condition, to: '$1deadwoodTransformation: true,\n$1$2', expected: matches }] : []),
        {
          src: '<<run maplebirch.tool.patch.traits.inject(_traitLists)>>',
          applybefore: '<<deadwood-reblooms-transformation-traits>>\n\t',
          expected: 1
        }
      ]
    }
  });

  const add = (title: string, ...traits: Trait[]) => core.tool.patch.traits.add(...traits.map(trait => ({ ...trait, title })));
  const t = (key: string) => core.t(`deadwood-reblooms:${key}`);
  const translated = (key: string, colour: Trait['colour'], has: Trait['has'], nameKey = 'name'): Trait => ({
    name: () => t(`${key}:${nameKey}`),
    colour,
    has,
    text: () => t(`${key}:text`)
  });

  const transformations = core.get('MoreTransformations');
  if (transformations) {
    const visiblePart = (key: string): boolean => {
      const part = V.transformationParts?.traits?.[key];
      return typeof part === 'string' && isPartEnabled(part);
    };
    add(
      'Transformation Traits',
      translated('Traits:deep_diver', 'blue', () => visiblePart('deep_diver')),
      translated('Traits:finned_limbs', 'lblue', () => visiblePart('finned_limbs')),
      translated('Traits:whale', 'lblue', () => (V.maplebirch?.transformation?.whale?.level ?? 0) >= 6, 'gender'),
      translated('Traits:hooves', 'def', () => visiblePart('hooves')),
      translated('Traits:sweatblood', 'tealhair', () => visiblePart('sweatblood')),
      translated('Traits:horse', 'softbrown', () => (V.maplebirch?.transformation?.horse?.level ?? 0) >= 6, 'gender'),
      translated('Traits:ravenFeathers', 'black', () => visiblePart('ravenFeathers')),
      translated('Traits:raven', 'black', () => (V.maplebirch?.transformation?.raven?.level ?? 0) >= 6, 'gender'),
      translated('Traits:ominousVoice', 'black', () => transformations.Raven.omen),
      ...['undying', 'desire', 'restless', 'undead'].map(key => translated(`Traits:${key}`, 'silver', () => transformations.Undead.active))
    );
    add(
      'General Traits',
      translated('coincave:trait:delver', 'teal', () => !!V.MoreTransformations?.treasure?.returns && !V.MoreTransformations.treasure.bound),
      translated('Traits:cherishedWish', 'teal', () => (V.MoreTransformations?.shrine?.wish?.count ?? 0) >= 7),
      translated('Traits:springglow', 'green', () => (V.MoreTransformations?.shrine?.harvests ?? 0) >= 3)
    );
  }

  const finance = core.get('Finance');
  if (finance) {
    const { company } = finance;
    const { shareholders } = company;
    const title = () => `finance:trait:${shareholders.controller ? 'controller' : 'board'}`;
    add(
      '???',
      translated('finance:trait:ascended', 'sub', () => !!V.Finance?.company && company.ascension.active)
    );
    add(
      'Special Traits',
      translated('finance:trait:executive', 'gold', () => !!V.Finance?.company?.board && company.executive)
    );
    add(
      'NPC Traits',
      translated('finance:trait:partner', 'gold', () => !!V.Finance?.company && company.partner),
      {
        name: () => t(`${title()}:name`),
        colour: () => (shareholders.controller ? 'green' : 'teal'),
        has: () => !!V.Finance?.company && (shareholders.controller || shareholders.director),
        text: () => t(`${title()}:text`)
      }
    );
    add(
      'Special Traits',
      translated('finance:trait:buyout', 'gold', () => V.Finance?.orphanage?.pc_bought_out === true)
    );
  }

  const breakthroughs = core.get('Breakthroughs');
  if (breakthroughs) {
    const divine = breakthroughs.divineTransformations;
    const prefix = 'Breakthroughs:divineTransformations:trait';
    add(
      'Transformation Traits',
      {
        ...translated(`${prefix}:angel`, 'gold', () => divine.angel),
        replace: 'Angel',
        text: () => t(`${prefix}:angel:text`) + (divine.trinity ? '' : ' ' + t(`${prefix}:angel:warning`))
      },
      { ...translated(`${prefix}:fallenAngel`, 'black', () => divine.fallenAngel), replace: 'Fallen Angel' },
      { ...translated(`${prefix}:ironWill`, 'silver', () => divine.fallenAngel), replace: 'Iron Will' },
      translated(
        `${prefix}:trinity`,
        () => `deadwood-reblooms-trinity${V.options.textAnimsAll ? ' deadwood-reblooms-trinity-animated' : ''}`,
        () => divine.trinity
      )
    );
    add(
      'Special Traits',
      translated('Breakthroughs:traits:sadomasochist', 'def', () => breakthroughs.sadomasochist),
      ...(['willpower', 'physique', 'beauty'] as const).map(key => translated(`Breakthroughs:traits:${key}`, 'gold', () => breakthroughs.unlocked(key))),
      ...(['exhibitionism', 'deviancy', 'promiscuity'] as const).map(key => translated(`Breakthroughs:traits:${key}`, 'lustful', () => breakthroughs.unlocked(key))),
      translated('Breakthroughs:traits:incorrigible', 'silver', () => breakthroughs.unlocked('incorrigible'))
    );
  }

  const resolve = core.get('Resolve');
  if (resolve) {
    const { medicine } = resolve;
    add(
      'General Traits',
      translated('resolve:trait:steady_mind', 'green', () => resolve.steadyMind)
    );
    add(
      'Medicinal Traits',
      ...MEDICINES.flatMap(item => [
        {
          name: () => lanSwitch(item.name[0], item.name[1]),
          colour: 'green',
          has: () => medicine.active(item.id),
          text: () => lanSwitch(`You have taken ${item.name[0]}. ${item.description[0]}`, `你已经服用了${item.name[1]}。${item.description[1]}`)
        },
        {
          name: () => lanSwitch(`${item.name[0]} dependence`, `${item.name[1]}依赖`),
          colour: 'purple',
          has: () => medicine.level(item.id) > 0,
          text: () => t(`Traits:medicine_dependence:${medicine.level(item.id) || 3}`)
        }
      ])
    );
  }

  if (core.get('BirdTower')) {
    add(
      'Special Traits',
      translated('birdtower:trait:falconer', 'green', () => V.BirdTower?.seen?.subadult === true && V.BirdTower.seen.immature === true)
    );
  }

  const romance = core.get('Romance');
  if (romance) {
    const robinPromised = () => V.Romance?.robin?.temple?.temple_promised === 'Robin';
    const sharedVow = () => V.Romance?.robin?.temple?.dual_promise === true;
    add(
      'General Traits',
      translated('Traits:dream_scar', 'black', () => romance.kylar.lostLamb.reward),
      ...[false, true].map(broken => ({
        replace: broken ? /^(?:Broken Promise:|破碎的承诺：)/ : /^(?:Rite of Promise:|承诺仪式：)/,
        name: () => {
          const prefix = broken ? lanSwitch('Broken Promise: ', '破碎的承诺：') : lanSwitch('Rite of Promise: ', '承诺仪式：');
          if (!robinPromised()) return prefix + core.auto(V.templePromised);
          const partner = V.templePromised === 'Sydney' ? `<span class='tentacle'>${lanSwitch('As Two, As One', '两者如一')}</span>` : core.auto('Robin');
          return prefix + partner;
        },
        colour: broken ? 'red' : 'blue',
        has: () => Boolean(V.templePromised || robinPromised()) && (V.player.virginity.temple === true) !== broken,
        text: () => t(`Traits:promise:${sharedVow() ? 'shared' : 'single'}:${broken ? 'broken' : 'intact'}`)
      }))
    );
    add(
      'NPC Traits',
      translated('wren:trait:ace', 'teal', () => romance.wren.ace),
      translated('Traits:confounded_vow', 'wraith', sharedVow),
      translated('robin:trait:solidarity', 'green', () => !!(V.Romance?.robin?.self_rent && !V.Romance.robin.both_rent && !V.Romance.robin.bailey_defeated)),
      translated('robin:trait:protected', 'teal', () => !!(V.Romance?.robin?.both_rent && !V.Romance.robin.bailey_defeated)),
      translated('robin:trait:free', 'def', () => Boolean(V.Romance?.robin?.bailey_defeated)),
      { ...translated('remy:trait:stockholm', 'white', () => Boolean(romance.remy.state.syndrome)), text: () => `<span class='red'>${t('remy:trait:stockholm:text')}</span>` }
    );
  }

  const temple = core.get('Temple');
  if (temple) {
    add(
      'General Traits',
      translated('Traits:exorcism', 'gold', () => temple.duties.trained)
    );
    add(
      'Special Traits',
      translated('Traits:choir_lead', 'green', () => V.Temple?.choir?.lead === true)
    );
  }

  const life = core.get('LifeSimulation');
  if (life) {
    add(
      'School Traits',
      ...(['science', 'maths', 'english', 'history'] as const).map(subject => translated(`LifeSimulation:academic:${subject}`, 'green', () => life.academics.has(subject))),
      translated('LifeSimulation:school:trait:attendancePass', 'green', () => V.LifeSimulation.school.attendance_exempt),
      translated('LifeSimulation:school:trait:prefect', 'green', () => V.LifeSimulation.school.role === 'prefect'),
      translated('LifeSimulation:school:trait:president', 'green', () => V.LifeSimulation.school.role === 'president')
    );
    add(
      'Special Traits',
      translated('LifeSimulation:symbiosis', 'def', () => life.symbiosis.count > 0),
      translated('LifeSimulation:casino:trait:dealer', 'green', () => V.LifeSimulation?.casino?.trained === true && (V.LifeSimulation.casino.good_shifts ?? 0) >= 10)
    );
  }

  const countryside = core.get('Countryside');
  if (countryside) {
    add(
      'Special Traits',
      translated('orchard:trait:winemaker', 'green', () => countryside.orchard.winery.skilled)
    );
    add(
      'Knowledge Traits',
      translated('Traits:beekeeping', 'green', () => countryside.apiary.skilled),
      translated('Traits:mushroom_cultivation', 'green', () => countryside.mushrooms.skilled),
      translated('Traits:berry_cultivation', 'green', () => (V.Countryside?.berries?.known?.length ?? 0) > 0)
    );
  }

  if (core.get('Transport')) {
    add(
      'Special Traits',
      translated('transport:trait:licence', 'green', () => V.Transport?.school?.motor_vehicle?.licensed === true)
    );
  }

  const street = core.get('StreetLife');
  if (street) {
    add(
      'Special Traits',
      translated('street:trait:bounty_hunter', 'green', () => street.bounties.bountyHunter === true),
      translated('street:trait:seasoned_driver', 'green', () => street.races.seasonedDriver === true),
      translated('street:trait:crew_leader', 'green', () => street.heist.crewLeader === true),
      translated('Traits:alley_instinct', 'green', () => street.alleyInstinct === true)
    );
  }

  if (transformations)
    add(
      'Transformation Traits',
      translated('Traits:foxfire', 'teal', () => transformations.foxfire)
    );
}
