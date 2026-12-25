export default function SharedDream(core: typeof maplebirch): void {
  const { tool } = core;

  // 退出梦境或停用相关模块时，先恢复保存的现实状态。
  tool.addTo('Header', () => {
    if (!V.Romance?.robin?.temple?.secret?.dream?.active || V.replayScene) return;
    const { State, Wikifier } = core.SugarCube;
    if (core.get('Romance') && State.passage.startsWith('Deadwood Reblooms Robin Temple Dream ')) return;
    new Wikifier(null, "<<deadwood-reblooms-secret-dream-wake 'interrupted'>>");
  });
}
