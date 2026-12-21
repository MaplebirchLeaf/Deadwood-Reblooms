export default function OrphanEvents(maplebirch: typeof window.maplebirch): void {
  maplebirch.dynamic.State.add('gate', 'deadwood-reblooms-ominous-mirror', {
    extra: { passage: ['Mirror'] },
    output: 'deadwood-reblooms-ominous-mirror-entry',
    cond: () =>
      V.Breakthroughs != null &&
      !V.replayScene &&
      !V.statFreeze &&
      !V.Breakthroughs.orphan_events.mirror_done &&
      V.Breakthroughs.orphan_events.mirror_day !== Math.floor(Time.days) &&
      V.settings.tentaclesEnabled &&
      !window.playerChastity() &&
      V.daily.mirrorTentacles !== 1 &&
      V.nextPassageCheck !== 'Mirror' &&
      maplebirch.SugarCube.State.peek(1)?.title === 'Bedroom',
    action: () => {
      V.Breakthroughs.orphan_events.mirror_day = Math.floor(Time.days);
    }
  });

  const events = ['doctor', 'judge', 'masturbation', 'erection'];
  const cases = events.map((event, i) => `<<case ${16 + i}>><<deadwood-reblooms-orphan-event "${event}">>`);
  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Home Events': [
        {
          src: '<<switch random(1, 15)>>',
          to: `<<switch random(1, ${15 + events.length})>>${cases.join('')}`,
          expected: 1
        }
      ]
    }
  });
}
