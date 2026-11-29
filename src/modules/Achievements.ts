import definitions from '../assets/achievements.json';

type AchievementModule = 'Finance' | 'BirdTower' | 'LifeSimulation' | 'MoreTransformations' | 'Countryside' | 'Romance' | 'StreetLife' | 'Breakthroughs' | 'Temple';

export default function Achievements(core: typeof maplebirch, module: AchievementModule): void {
  core.tool.onInit(() => {
    for (const entry of definitions) {
      if (entry.module !== module) continue;
      setup.feats[entry.id] ??= {
        get title() {
          return lanSwitch(entry.title[0], entry.title[1]);
        },
        get desc() {
          return lanSwitch(entry.description[0], entry.description[1]);
        },
        difficulty: entry.difficulty,
        series: '',
        filter: entry.filter,
        ...('softLockable' in entry && entry.softLockable ? { softLockable: true } : {})
      };
    }
  });

  const award = (event: string, feat: string, when: () => boolean, passage?: string[]) => {
    core.dynamic.regStateEvent('append', event, {
      output: `earnFeat "${feat}"`,
      cond: () => V.feats?.currentSave[feat] === undefined && when(),
      ...(passage ? { extra: { passage } } : {})
    });
  };

  switch (module) {
    case 'LifeSimulation': {
      award('life-simulation-history-feat', 'Local History Exhibition', () => V.LifeSimulation?.history_project?.status === 'won');
      award('life-simulation-president-feat', 'Student Council President', () => V.LifeSimulation?.school?.role === 'president');
      award('life-simulation-naked-school-feat', 'Naked School', () => V.LifeSimulation?.school?.dress?.highest === 'mandatoryNudity');

      award('life-simulation-casino-streak-feat', 'Deadwood Winning Streak', () => (V.LifeSimulation?.casino?.statistics.best_streak ?? 0) >= 5);
      award('life-simulation-casino-profit-feat', 'Deadwood Big Night', () => (V.LifeSimulation?.casino?.statistics.best_night_profit ?? 0) >= 1000000);
      award('life-simulation-casino-dealer-feat', 'Deadwood Steady Dealer', () => (V.LifeSimulation?.casino?.good_shifts ?? 0) >= 10);
      break;
    }
    case 'MoreTransformations': {
      award('horse-transformation-feat', 'Horse Transformation', () => (V.maplebirch?.transformation?.horse?.level ?? 0) >= 6);
      award('whale-transformation-feat', 'Whale', () => (V.maplebirch?.transformation?.whale?.level ?? 0) >= 6);
      award('raven-transformation-feat', 'Raven Transformation', () => (V.maplebirch?.transformation?.raven?.level ?? 0) >= 6);

      award(
        'undead-transformation-feat',
        'Deadwood Cursed Flesh',
        () =>
          !V.statFreeze &&
          !V.replayScene &&
          !V.frozenValues &&
          ((V.MoreTransformations?.treasure?.bound && core.get('MoreTransformations')?.Undead.active) || (V.MoreTransformations?.treasure?.returns ?? 0) > 0)
      );

      award('undead-cure-feat', 'Deadwood Back Among the Living', () => !V.statFreeze && !V.replayScene && !V.frozenValues && (V.MoreTransformations?.treasure?.returns ?? 0) > 0);
      break;
    }
    case 'Breakthroughs': {
      award('beauty-max', 'Unadorned', () => V.Breakthroughs != null && core.get('Breakthroughs')?.beauty.max === true);
      award('deviancy-max', 'Beyond Nature', () => V.Breakthroughs != null && core.get('Breakthroughs')?.deviancy.max === true);
      award('exhibitionism-max', 'Beyond Shame', () => V.Breakthroughs != null && core.get('Breakthroughs')?.exhibitionism.max === true);
      award('physique-max', 'Unbreakable', () => V.Breakthroughs != null && core.get('Breakthroughs')?.physique.max === true);
      award('promiscuity-max', 'Every Inch', () => V.Breakthroughs != null && core.get('Breakthroughs')?.promiscuity.max === true);
      award('willpower-max', 'Sovereign Will', () => V.Breakthroughs != null && core.get('Breakthroughs')?.willpower.max === true);
      award('vanilla-plus-all-max-feat', 'Every Limit Broken', () => V.Breakthroughs != null && V.Breakthroughs.traits.incorrigible);
      break;
    }
    case 'Finance': {
      award('finance-board-seat-feat', 'Deadwood Board Seat', () => V.Finance?.company?.shareholders?.board === true);
      // 控股按当前已交割的股份计算。
      award('finance-controlling-stake-feat', 'Deadwood Controlling Stake', () => V.Finance?.company?.shareholders != null && core.get('Finance')?.company.shareholders.controller === true);
      award('finance-black-raven-feat', 'Deadwood Black Raven', () => V.Finance?.company?.ascension?.recognized === true);
      award('finance-comeback-feat', 'Deadwood Comeback', () => V.Finance?.brokerage?.margin != null && core.get('Finance')?.margin.recovered === true);

      award(
        'property-keys-feat',
        'Own Keys',
        () => {
          const estate = core.get('Finance')?.realEstate;
          return V.Finance?.real_estate != null && !!estate && estate.properties.some(property => estate.owns(property.id));
        },
        ['Deadwood Reblooms Property Office', 'Deadwood Reblooms Property Home']
      );

      award(
        'property-furniture-feat',
        'Feels Like Home',
        () => {
          const estate = core.get('Finance')?.realEstate;
          return V.Finance?.real_estate != null && !!estate && estate.properties.some(property => estate.furniture.complete(property.id));
        },
        ['Deadwood Reblooms Property Furniture Catalogue', 'Deadwood Reblooms Property Home']
      );
      break;
    }
    case 'StreetLife': {
      award('street-life-first-bounty-feat', 'Deadwood First Bounty', () => (V.StreetLife?.bounties?.completed ?? 0) >= 1);
      break;
    }
    case 'Romance': {
      award(
        'romance-kylar-shadows-feat',
        'Deadwood Kylar Out of Shadows',
        () => V.Romance?.kylar != null && V.Romance.kylar.stalk_day >= 0 && (V.Romance.kylar.stay_invited || V.Romance.kylar.prison_day >= 0)
      );
      award('romance-whitney-even-feat', 'Deadwood Whitney Even Now', () => V.Romance?.whitney?.reunited === true);
      break;
    }
    case 'Temple': {
      award('deadwood-reblooms-temple-choir-lead-feat', 'Deadwood Reblooms Choir Lead', () => !V.replayScene && !!V.feats?.currentSave && V.Temple?.choir.lead === true);
      break;
    }
  }
}
