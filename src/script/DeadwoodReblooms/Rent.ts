export default function Rent(maplebirch: typeof window.maplebirch): void {
  const { rent } = maplebirch.get('DeadwoodReblooms')!;
  maplebirch.tool.macro.wrap(
    'robinpay',
    next => {
      if (!rent.robinFree) return next();
    },
    ':storyinit'
  );
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Robin': [{ src: 'and !$weekly.robin.gavePcSavings', applyafter: ' and !maplebirch.get("DeadwoodReblooms").rent.robinFree', expected: 1 }],
      'Widgets Journal': [
        { src: '<<if $bailey.rent.daysUntilDue isnot undefined>>', applybefore: '<<if !maplebirch.get("DeadwoodReblooms").rent.pcFree>>', expected: 1 },
        { src: '<<if $bailey.rent.confiscation?.items?.length gt 0>>', applybefore: '<</if>>', expected: 1 }
      ]
    },
    locationPassage: {
      'Robin Money': [{ src: '<<set $robin.rent.missedPayments += 1>>', to: '<<if !maplebirch.get("DeadwoodReblooms").rent.robinFree>>$&<</if>>', expected: 1 }],
      "Bailey's Office": [
        {
          srcmatchgroup: /!\$robin\.rent\.pcPaysForRobin/g,
          applyafter: ' and maplebirch.get("DeadwoodReblooms").rent.canCombine',
          expected: 2
        }
      ]
    }
  });
}
