export default function OrphanEvents(maplebirch: typeof window.maplebirch): void {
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
