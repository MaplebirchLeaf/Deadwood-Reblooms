// 读档时恋人模块可能已关闭。只有正在演绎的两类梦境需要解冻。
export default function Dreams(maplebirch: typeof window.maplebirch): void {
  const romance = maplebirch.get('Romance');
  maplebirch.tool.addTo('Header', () => {
    if (!V.Romance || V.replayScene) return;
    const { passage } = maplebirch.SugarCube.State;
    if (V.Romance.kylar?.lost_lamb?.active && !(passage === 'Deadwood Reblooms Lost Lamb Memory' && romance?.kylar.lostLamb.active)) {
      return '<<deadwood-reblooms-lost-lamb-wake>>';
    }
    if (V.Romance.robin?.temple?.secret?.dream?.active && !(romance && passage.startsWith('Deadwood Reblooms Robin Temple Dream '))) {
      return "<<deadwood-reblooms-secret-dream-wake 'interrupted'>>";
    }
  });
}
