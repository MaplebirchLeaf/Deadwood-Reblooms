import Horse from './MoreTransformations/Horse';
import Whale from './MoreTransformations/Whale';
import Raven from './MoreTransformations/Raven';
import Undead from './MoreTransformations/Undead';
import Vampire from './MoreTransformations/Vampire';
import Traits from './MoreTransformations/Traits';
import Reactions from './MoreTransformations/Reactions';
import Foxfire from './MoreTransformations/Foxfire';

export default function MoreTransformations(core: typeof maplebirch): void {
  if (!core.get('MoreTransformations')) {
    // 暂停模块时保留原档已有的转化进度，不注册形态和效果。
    core.char.transformation.hooks.clear.add('deadwood-reblooms', valid => {
      if (V.MoreTransformations) for (const name of ['horse', 'whale', 'raven', 'undead', 'vampire']) valid.names.add(name);
    });
    return;
  }
  const { tool } = core;
  Horse(core);
  Whale(core);
  Raven(core);
  Undead(core);
  Vampire(core);
  Foxfire(core);
  Traits(core);
  Reactions(core);

  const antiques = () => {
    for (const [id, key, name, cn_name, icon] of [
      ['antiquecursedcoin', 'treasure:antique', 'Cursed Gold Coin', '诅咒金币', 'cursed-coin'],
      ['antiquebrasscrewtag', 'harbour:crew-tag', 'Old Crew Tag', '旧船员名牌', 'brass-crew-tag']
    ]) {
      const t = (field: string) => core.t(`deadwood-reblooms:${key}:${field}`);
      tool.patch.antiques.add(id, { name, cn_name, icon: `antiques/antique-${icon}.png`, hint: t('hint'), museum: t('museum'), journal: t('journal'), journalName: t('journalName') });
    }
  };
  antiques();
  core.on(':language', antiques);
}
