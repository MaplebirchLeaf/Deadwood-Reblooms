export default function Eden(core: typeof maplebirch): void {
  core.tool.addTo('BeforeLinkZone', {
    widget: 'deadwood-reblooms-eden-daily',
    passage: ['Eden Shoot', 'Eden Shoot First Focus', 'Eden Shoot Focus', 'Eden Hunt 3', 'Eden Dinner', 'Eden Forest Search']
  });
}
