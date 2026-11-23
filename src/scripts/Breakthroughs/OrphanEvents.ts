// ./src/scripts/Breakthroughs/OrphanEvents.ts

export default function OrphanEvents(maplebirch: typeof window.maplebirch): void {
  maplebirch.dynamic.regStateEvent('gate', 'deadwood-reblooms-ominous-mirror', {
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

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Home Events': [
        {
          src: '\t<<switch random(1, 15)>>',
          to: '\t<<switch random(1, 19)>>',
          expected: 1
        },
        {
          src: '\t\t<<case 15>>',
          applybefore:
            '\t\t<<case 16>>\n' +
            '\t\t\t<<if $fame.sex lte 50 or $fame.rape lte 50 or $fame.bestiality lte 50>>\n' +
            '\t\t\t\t<<deadwood-reblooms-orphan-event "doctor">>\n' +
            '\t\t\t<<else>>\n' +
            '\t\t\t\t<<deadwood-reblooms-orphan-skip>>\n' +
            '\t\t\t<</if>>\n' +
            '\t\t<<case 17>>\n' +
            '\t\t\t<<deadwood-reblooms-orphan-event "judge">>\n' +
            '\t\t<<case 18>>\n' +
            '\t\t\t<<deadwood-reblooms-orphan-event "masturbation">>\n' +
            '\t\t<<case 19>>\n' +
            '\t\t\t<<deadwood-reblooms-orphan-event "erection">>\n',
          expected: 1
        }
      ]
    }
  });
}
