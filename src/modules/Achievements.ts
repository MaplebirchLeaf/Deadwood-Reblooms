import definitions from '../assets/achievements.json';
import boosts from '../assets/breakthroughs/boosts.json';
import type { BreakthroughsAttribute } from './constants/breakthroughs';

type AchievementModule = 'Finance' | 'BirdTower' | 'LifeSimulation' | 'MoreTransformations' | 'Countryside' | 'Romance' | 'StreetLife' | 'Breakthroughs' | 'Temple' | 'Transport';

function earn(core: typeof maplebirch, feat: string): void {
  if (V.replayScene || V.frozenValues) return;
  core.SugarCube.Wikifier.wikifyEval(`<<earnFeat "${feat}">>`);
  const date = V.feats.currentSave[feat];
  const saved = core.SugarCube.State.current?.variables.feats as typeof V.feats | undefined;
  if (date && saved?.currentSave) saved.currentSave[feat] = date;
}

export default function Achievements(core: typeof maplebirch, module: AchievementModule): void {
  for (const { module: owner, id, ...config } of definitions) {
    if (owner === module) core.tool.patch.feats.add(id, config);
  }

  const award = (event: string, feat: string, when: () => boolean, passage?: string[]) => {
    core.dynamic.regStateEvent('append', event, {
      action: () => earn(core, feat),
      cond: () => !!V.feats?.currentSave && V.feats.currentSave[feat] === undefined && when(),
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
      award('shrine-home-feat', 'Deadwood Reblooms Tsukihan Home', () => !V.replayScene && !V.statFreeze && V.MoreTransformations?.shrine?.home_invited === true);
      break;
    }
    case 'Breakthroughs': {
      for (const { attribute, feat } of boosts) {
        award(`${attribute}-max`, feat, () => V.Breakthroughs != null && core.get('Breakthroughs')?.[attribute as BreakthroughsAttribute].max === true);
      }
      award('vanilla-plus-all-max-feat', 'Every Limit Broken', () => V.Breakthroughs != null && V.Breakthroughs.traits.incorrigible);
      break;
    }
    case 'Finance': {
      award('finance-chief-executive-feat', 'Deadwood Chief Executive', () => !!V.Finance?.company?.board && core.get('Finance')?.company.executive === true);
      award('finance-board-seat-feat', 'Deadwood Board Seat', () => V.Finance?.company?.shareholders?.board === true);
      award('finance-first-dividend-feat', 'Deadwood First Dividend', () => (V.Finance?.company?.board?.distribution?.last_payment?.total ?? 0) > 0);
      // 控股按当前已交割的股份计算。
      award('finance-controlling-stake-feat', 'Deadwood Controlling Stake', () => V.Finance?.company?.shareholders != null && core.get('Finance')?.company.shareholders.controller === true);
      award('finance-black-raven-feat', 'Deadwood Black Raven', () => V.Finance?.company?.ascension?.recognized === true);
      award('finance-comeback-feat', 'Deadwood Comeback', () => V.Finance?.brokerage?.margin != null && core.get('Finance')?.margin.recovered === true);
      award('finance-night-ledger-feat', 'Deadwood Night Ledger', () => {
        const night = V.Finance?.underworld;
        return !!night && night.jobs_done > 0 && night.laundered_total > 0 && !!night.last_raid && night.last_raid.response !== 'fine';
      });
      award('finance-right-of-way-feat', 'Deadwood Right of Way', () => V.Finance?.politics?.rural_clash_state.resolution === 'settlement');
      award('finance-on-the-record-feat', 'Deadwood On the Record', () => V.Finance?.scandal?.resolved_tags.some(tag => tag.startsWith('public:')) === true);
      award(
        'property-banquet-feat',
        'Deadwood House Full of Guests',
        () => {
          const banquet = V.Finance?.real_estate && core.get('Finance')?.realEstate.banquet;
          if (!banquet || V.statFreeze) return false;
          const { stage, result, interrupted } = banquet.state;
          return stage === 'finished' && !interrupted && (result === 'good' || result === 'mixed') && banquet.guests.seated.length >= 3;
        },
        ['Deadwood Reblooms Property Banquet End']
      );
      award('property-greenhouse-feat', 'Deadwood Lakeside Greenhouse', () => {
        const estate = core.get('Finance')?.realEstate;
        return !V.replayScene && !V.statFreeze && !!V.Finance?.real_estate && !!estate?.owns('lakeside') && estate.facilitiesAt('lakeside').some(room => room.id === 'greenhouse');
      });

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
    case 'Countryside': {
      award('countryside-flowering-feat', 'Deadwood From Blossom to Bottle', () => {
        const countryside = core.get('Countryside');
        return !V.replayScene && !V.statFreeze && (V.Countryside?.orchard?.orders_completed ?? 0) >= 8 && !!countryside?.apiary.skilled && countryside.orchard.winery.skilled;
      });
      break;
    }
    case 'Romance': {
      award('romance-shared-vow-feat', 'Deadwood Reblooms Shared Vow', () => !V.statFreeze && V.Romance?.robin?.temple?.dual_promise === true && V.Romance.robin.temple.secret.stage === 'complete', [
        'Deadwood Reblooms Robin Temple Secret Aftermath'
      ]);
      award(
        'romance-kylar-shadows-feat',
        'Deadwood Kylar Out of Shadows',
        () => V.Romance?.kylar != null && V.Romance.kylar.stalk_day >= 0 && (V.Romance.kylar.stay_invited || V.Romance.kylar.prison_day >= 0)
      );
      award('romance-whitney-even-feat', 'Deadwood Whitney Even Now', () => V.Romance?.whitney?.reunited === true);
      core.tool.wrap(
        'awardVirginityFeat',
        function (next) {
          const name = this.args[0];
          const result = next();
          if ((name === 'Mason' || name === 'Remy') && !V.replayScene && !V.frozenValues) core.SugarCube.Wikifier.wikifyEval(`<<earnFeat "Deadwood Reblooms ${name} First Time">>`);
          return result;
        },
        'storyinit'
      );
      break;
    }
    case 'Temple': {
      award('deadwood-reblooms-temple-choir-lead-feat', 'Deadwood Reblooms Choir Lead', () => !V.replayScene && !!V.feats?.currentSave && V.Temple?.choir.lead === true);
      break;
    }
  }
}
