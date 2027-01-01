import Horse from './MoreTransformations/Horse';
import Whale from './MoreTransformations/Whale';
import Raven from './MoreTransformations/Raven';
import Undead from './MoreTransformations/Undead';
import Vampire from './MoreTransformations/Vampire';
import Traits from './MoreTransformations/Traits';
import Reactions from './MoreTransformations/Reactions';
import Foxfire from './MoreTransformations/Foxfire';

export default function MoreTransformations(core: typeof maplebirch): void {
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
