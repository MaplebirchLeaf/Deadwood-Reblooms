import definitions from '@/assets/Finance/achievements.json';

export function earn(core: typeof maplebirch, feat: string): void {
  if (!V.replayScene && !V.frozenValues && !V.statFreeze && !V.feats.currentSave[feat]) core.SugarCube.Wikifier.wikifyEval(`<<earnFeat "${feat}">>`);
}

export default function Achievements(core: typeof maplebirch): void {
  for (const { id, ...config } of definitions) {
    core.tool.patch.feats.add(id, config);
    if (config.altDesc) {
      const [en, cn] = config.altDesc;
      core.once(':passagestart', () => {
        Object.defineProperties(setup.feats[id], {
          altDesc: { get: () => lanSwitch(en, cn) },
          altDescCond: { value: config.altDescCond }
        });
      });
    }
  }

  core.tool.macro.after(
    'awardVirginityFeat',
    function () {
      if (this.args[0] === 'Adrian') earn(core, 'Deadwood Reblooms Adrian the Cautious');
    },
    ':storyinit'
  );

  const finance = core.get('Finance')!;
  const award = (event: string, feat: string, when: () => boolean, passage?: string[]) => {
    core.dynamic.State.add('append', 'deadwood-reblooms-' + event, {
      action: () => earn(core, feat),
      cond: () => !finance.debug.inRitual && !V.feats.currentSave[feat] && when(),
      ...(passage ? { extra: { passage } } : {})
    });
  };

  award('finance-chief-executive-feat', 'Deadwood Reblooms Chief Executive', () => finance.company.executive);
  award('finance-board-seat-feat', 'Deadwood Reblooms Board Seat', () => V.Finance.company.shareholders.board);
  // 控股按当前已交割的股份计算。
  award('finance-controlling-stake-feat', 'Deadwood Reblooms Controlling Stake', () => finance.company.shareholders.controller);
  award('finance-one-of-us-feat', 'Deadwood Reblooms One of Us', () => V.Finance.company.ascension.recognized);
  award('finance-follow-the-money-feat', 'Deadwood Reblooms Follow the Money', () => V.Finance.company.ascension.recognized && finance.company.ascension.missing.length === 0);
  award('finance-comeback-feat', 'Deadwood Reblooms Comeback', () => finance.margin.recovered);
  award('finance-right-of-way-feat', 'Deadwood Reblooms Right of Way', () => V.Finance.politics.rural_clash_state.resolution === 'settlement');
  award('finance-on-the-record-feat', 'Deadwood Reblooms On the Record', () => V.Finance.scandal.resolved_tags.some(tag => tag.startsWith('public:')));
  award(
    'property-banquet-feat',
    'Deadwood Reblooms House Full of Guests',
    () => {
      const banquet = finance.realEstate.banquet;

      const { stage, result, interrupted } = V.Finance.real_estate.banquet;
      return stage === 'finished' && !interrupted && (result === 'good' || result === 'mixed') && banquet.guests.seated.length >= 3;
    },
    ['Deadwood Reblooms Property Banquet End']
  );

  award('finance-corner-office-feat', 'Deadwood Reblooms Corner Office', () => V.Finance.adrian.career === 5 && C.npc.Adrian.love >= 35);

  award(
    'property-furniture-feat',
    'Deadwood Reblooms Feels Like Home',
    () => {
      const estate = finance.realEstate;
      return estate.properties.some(property => estate.furniture.complete(property.id));
    },
    ['Deadwood Reblooms Property Furniture Catalogue', 'Deadwood Reblooms Property Home']
  );

  award('finance-casino-streak-feat', 'Deadwood Reblooms Winning Streak', () => V.Finance.casino.statistics.best_streak >= 5);
  award('finance-casino-profit-feat', 'Deadwood Reblooms Big Night', () => V.Finance.casino.statistics.best_night_profit >= 1000000);
  award('finance-casino-dealer-feat', 'Deadwood Reblooms Steady Dealer', () => finance.casino.practised);
}
