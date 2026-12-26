export default function SecretPromise(core: typeof maplebirch): void {
  const { tool } = core;

  // 退出梦境或停用相关模块时，先恢复保存的现实状态。
  tool.addTo('Header', () => {
    if (!V.Romance?.robin?.temple?.secret?.dream?.active || V.replayScene) return;
    const { State, Wikifier } = core.SugarCube;
    if (core.get('Romance') && State.passage.startsWith('Deadwood Reblooms Robin Temple Dream ')) return;
    new Wikifier(null, "<<deadwood-reblooms-secret-dream-wake 'interrupted'>>");
  });

  tool.macro.after('temple_scriptorium_options', function () {
    if (core.passage.title === 'Temple Scriptorium') new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-secret-promise-folio>>');
  });

  tool.inject({
    locationPassage: {
      'Lake Shore': [
        {
          // 正常离开分支内，不能在原版危险事件发生时另开出行入口。
          src: '<<foresticon>>',
          applybefore: '<<deadwood-reblooms-secret-promise-lake>>',
          expected: 1
        }
      ]
    },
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
