import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function RevelationNotice(core: MaplebirchCore): void {
  if (!core.host.modLoader.modUtils.getModListNameNoAlias().includes('revelation-the-book-of-return')) return;

  // 两个包会改动同一批原版挂点；只提示玩家卸下独立版，不改动其安装与存档。
  core.tool.addTo(
    'Header',
    () =>
      `<p id="deadwood-reblooms-revelation-conflict" class="red" role="alert">${lanSwitch(
        'Deadwood Reblooms already includes Revelation: The Book of Return. Unload the standalone mod in ModLoader and reload before continuing.',
        '枯木逢春已包含《默示录：归途之书》。请在模组加载器中停用独立版并重载，再继续游戏。'
      )}</p>`
  );
}
