export default function Achievements(core: typeof maplebirch): void {
  const mod = core.get('DeadwoodReblooms')!;
  core.tool.macro.after(
    'awardVirginityFeat',
    function () {
      if (this.args[0] === 'Adrian') mod.earn('Deadwood Reblooms Adrian the Cautious');
    },
    ':storyinit'
  );

  const finance = core.get('Finance')!;
  const checks: [string, () => boolean][] = [
    ['Deadwood Reblooms Chief Executive', () => finance.company.executive],
    ['Deadwood Reblooms Board Seat', () => V.Finance.company.shareholders.board],
    ['Deadwood Reblooms Controlling Stake', () => finance.company.shareholders.controller],
    ['Deadwood Reblooms One of Us', () => V.Finance.company.ascension.stage === 'recognized'],
    ['Deadwood Reblooms Comeback', () => finance.margin.recovered],
    ['Deadwood Reblooms Right of Way', () => V.Finance.politics.rural_clash_state.resolution === 'settlement'],
    ['Deadwood Reblooms On the Record', () => V.Finance.scandal.resolved_tags.some(tag => tag.startsWith('public:'))],
    ['Deadwood Reblooms Corner Office', () => V.Finance.adrian.career === 5 && C.npc.Adrian.love >= 35],
    ['Deadwood Reblooms Big Night', () => V.Finance.casino.statistics.best_night_profit >= 1000000],
    ['Deadwood Reblooms Steady Dealer', () => finance.casino.practised],
    [
      'Deadwood Reblooms Feels Like Home',
      () => {
        if (!['Deadwood Reblooms Property Furniture Catalogue', 'Deadwood Reblooms Property Home'].includes(V.passage)) return false;
        const estate = finance.realEstate;
        return estate.properties.some(property => estate.furniture.complete(property.id));
      }
    ]
  ];
  core.dynamic.State.add('append', 'deadwood-reblooms-finance-feats', {
    cond: () => !finance.debug.inRitual && !V.replayScene && !V.frozenValues && !V.statFreeze,
    action: () => {
      for (const [feat, achieved] of checks) if (!V.feats.currentSave[feat] && achieved()) mod.earn(feat);
    }
  });
}
