export default function SecretPromise(core: typeof maplebirch): void {
  const { tool } = core;

  tool.macro.after('temple_scriptorium_options', function () {
    if (core.passage.title === 'Temple Scriptorium') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-secret-promise-folio>>');
  });

  tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-secret-promise-lake'], passage: 'Lake Shore' });
  tool.inject({
    widgetPassage: {
      'Widgets Nightmares': [
        {
          src: '<<if $_possibleNightmares.length gte 1>>',
          applybefore: '<<deadwood-reblooms-secret-dream-check>><<if _secretDreamReady>><<set $_possibleNightmares.pushUnique("Deadwood Reblooms Robin Temple Dream Start")>><</if>>\n',
          expected: 1
        }
      ]
    }
  });
}
