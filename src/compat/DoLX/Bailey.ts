// DoLX 自带适配 HBSC 的 RBE。服装插件注册前跳过独立包的重复内容，只影响本次加载。
export default function Bailey(core: typeof maplebirch): void {
  if (!core.modUtils.getModListNameNoAlias().includes('BaileyExpansion')) return;
  const files = core.host.modLoader.modSC2DataManager.getSC2DataInfoAfterPatch().scriptFileItems;
  if (!files.getByNameWithOrWithoutPath('xchange.js') || !files.getByNameWithOrWithoutPath('rbe.js')?.content.includes('BAILEY_EXPANSION_VERSION')) return;
  const mod = core.modUtils.getMod('BaileyExpansion')!;
  mod.cache.scriptFileItems.clean();
  mod.cache.styleFileItems.clean();
  mod.cache.passageDataItems.clean();
  mod.replacePatcher.length = 0;
  mod.bootJson.addonPlugin = mod.bootJson.addonPlugin?.filter((addon: { modName: string }) => addon.modName !== 'TweeReplacer' && addon.modName !== 'ModdedClothesAddon');
}
