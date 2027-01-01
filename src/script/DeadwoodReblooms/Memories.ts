export default function Memories(maplebirch: typeof window.maplebirch): void {
  // 原版搜索、播放标记早于正文。只记录玩家实际见过的内容，不能据此让凯拉尔知道调查结果。
  const manor: Record<string, string> = {
    'Manor Kylar Word 2': 'parents',
    'Manor Kylar Secret 4': 'attic',
    'Manor Kylar Secret 5': 'question',
    'Manor Garden Trim': 'trim',
    'Library Altar Forbidden 2': 'missingPages',
    'Temple Scriptorium Altar Letters': 'letters',
    'Manor Tape 4': 'tape',
    'Manor Tape 5': 'tapeParents'
  };
  maplebirch.dynamic.State.add('append', ':deadwood-reblooms-manor', {
    extra: { passage: Object.keys(manor) },
    cond: () => !V.replayScene && !V.statFreeze && !V.frozenValues && !V.nextPassage && !V.nextPassageCheck,
    action: () => maplebirch.npc.memory('Kylar').add('deadwood-reblooms:' + manor[maplebirch.SugarCube.State.passage])
  });
  // 离开原版问答就会清空问题列表。凯拉尔的梦和石灰窑共用主教实际讲过的回答。
  maplebirch.dynamic.State.add('append', ':deadwood-reblooms-auriga', {
    extra: { passage: ['Temple Confessor Intro Ask'] },
    cond: () => V.confessorQuestion === 'auriga' && V.confessorQuestions?.includes('auriga') && V.per_npc.bishop && !V.replayScene && !V.statFreeze && !V.frozenValues,
    action: () => maplebirch.npc.memory('per:bishop').add('deadwood-reblooms:auriga')
  });
}
