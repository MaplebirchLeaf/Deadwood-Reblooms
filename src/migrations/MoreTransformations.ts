import type { MoreTransformationsState } from '@/module/MoreTransformations';

export default function convertTransformations(state: MoreTransformationsState): void {
  const { treasure, harbour, shrine } = state;
  if (!('zephyrCoins' in treasure)) return;
  for (const owner of ['zephyr', 'crew', 'museum'] as const) {
    treasure[`${owner}_coins`] = Reflect.get(treasure, owner + 'Coins');
    Reflect.deleteProperty(treasure, owner + 'Coins');
  }
  treasure.voyage = treasure.voyage ? 'cave' : null;
  if ('needsEffects' in harbour.raid) {
    harbour.raid.needs_effects = !!harbour.raid.needsEffects;
    delete harbour.raid.needsEffects;
  }
  if ('action' in harbour.captivity) delete harbour.captivity.action;
  if ('action' in shrine) delete shrine.action;
  if ('favour_result' in shrine) {
    if (shrine.favour_result && V.passage === 'Deadwood Raven Shrine Favour') {
      shrine.scene = 'favour';
      shrine.step = String(shrine.favour_result);
    }
    delete shrine.favour_result;
  }
  const wish = shrine.wish as typeof shrine.wish & { ready?: boolean; returned?: boolean };
  wish.status = wish.returned ? 'returned' : wish.ready ? 'ready' : wish.kind ? 'pending' : 'none';
  delete wish.ready;
  delete wish.returned;
  if ('version' in state) delete state.version;
}
