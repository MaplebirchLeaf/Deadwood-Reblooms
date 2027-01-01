// 暂停模块时保留原档已有的转化进度，不注册形态和效果。
export default function Transformations(core: typeof maplebirch): void {
  core.char.transformation.hooks.clear.add('deadwood-reblooms', valid => {
    if (V.MoreTransformations) for (const name of ['horse', 'whale', 'raven', 'undead', 'vampire']) valid.names.add(name);
  });
}
