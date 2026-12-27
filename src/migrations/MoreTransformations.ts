import type { ShrineState } from '@/module/MoreTransformations/Shrine';

export default function convertShrine(shrine: ShrineState & { favour_result?: string }): void {
  if (shrine.favour_result && V.passage === 'Deadwood Reblooms Raven Shrine Favour') {
    shrine.scene = 'favour';
    shrine.step = shrine.favour_result;
  }
  delete shrine.favour_result;
  const { daily, wish } = shrine;
  if ('wish' in daily) delete daily.wish;
  if (!('returned' in wish)) return;
  const old = wish as typeof wish & { ready?: boolean; returned?: boolean; pledge?: 'left' | 'used' | '' };
  wish.status = old.pledge || (old.returned ? 'returned' : old.ready ? 'ready' : wish.kind ? 'pending' : 'none');
  delete old.ready;
  delete old.returned;
  delete old.pledge;
}
