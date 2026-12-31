export default function Combat(core: typeof maplebirch): void {
  const forms = core.get('MoreTransformations')!;
  const { vampire } = forms;
  const action = 'deadwoodDrinkBlood';
  const bloodless = ['ship_undead', 'harbour_ghost', 'coin_guard'].map(id => 'deadwood_reblooms_' + id);
  const vampireVariants = ['vampire', 'moor_vampire', 'thrall', 'count', 'impaler'].map(id => 'deadwood_reblooms_' + id);

  function target() {
    if (!vampire.fangs || vampire.blood >= 1000 || V.statFreeze || V.frozenValues || V.replayScene) return;
    if (V.combat !== 1 || V.enemytype !== 'man' || V.enemyhealth <= 0 || V.consensual !== 0 || V.finish || V.possessed || V.nextPassage || V.nextPassageCheck) return;
    if (V.position === 'stalk' || V.gloryhole || V.punishmentposition === 'gloryhole' || V.walltype === 'front') return;
    const index = V.mouthtarget;
    const npc = V.NPCList[index];
    if (npc?.active !== 'active' || npc.stance === 'defeated' || (V.enemyno >= 2 && npc.health <= 0) || (V.fightTargets && !V.fightTargets.includes(index))) return;
    if (V.mouthuse === 0) {
      if (V.head === 'grappled' || V.head === 'bound') return;
    } else if (!['lefthand', 'righthand'].includes(V.mouthuse) || npc[V.mouthuse] !== 'mouth') return;
    if (npc.type !== 'human' || npc.monster === 'monster' || npc.role === 'creature' || npc.skinType === 'ghost') return;
    if (npc.deadwood_reblooms_drained || npc.fullDescription === 'Ivory Wraith' || bloodless.includes(npc.per ?? '')) return;
    const name = V.npc[V.npcrow.indexOf(index)] ?? npc.fullDescription;
    if (!setup.NPCNameList.includes(name)) return { npc };
    if (V.ivoryWraith.mimic.npc !== name && !vampire.donors.drained(name)) return { npc, name };
  }

  core.combat.actions.reg({
    id: 'vampire-drink',
    actionType: 'mouthaction',
    cond: () => ['free', 'lefthand', 'righthand'].includes(T.mouthOptions) && !!target(),
    display: () => lanSwitch('Drink blood', '饮血'),
    value: () => action,
    color: 'def',
    order: 1,
    effect: () => (V.mouthaction === action && target() ? '<<deadwood-reblooms-vampire-drink>>' : '<<set $mouthactiondefault to "rest">>')
  });

  const { macro } = core.tool;
  macro.wrap(
    'internalejac',
    function (next) {
      const absorbed = V.demonabsorb;
      const result = next();
      if (V.combat !== 1 || !forms.crimsonFeast || !(V.demonabsorb > absorbed) || V.statFreeze || V.frozenValues || V.replayScene || vampire.blood >= 1000) return result;
      if (!this.contextHas(({ name }) => name === 'oralejacstat' || name === 'vaginalejacstat' || name === 'analejacstat')) return result;

      // 原版用这两个槽位结算各自的对手，多人遭遇中不能用玩家当前选中的目标。
      let slot: number | undefined;
      if (V.enemytype === 'man' && this.contextHas(({ name }) => name === 'ejaculation') && T.condomResult !== 'contained') slot = T.npcSlot;
      else if (V.enemytype === 'beast' && this.contextHas(({ name }) => name === 'beastejaculation')) slot = T.beastSlot;
      if (typeof slot !== 'number') return result;
      const npc = V.NPCList[slot];
      if (!npc || npc.penis === 'none' || npc.strapon?.state === 'worn' || npc.penisdesc?.includes('strap-on') || npc.type === 'plant' || npc.skinType === 'ghost') return result;
      if (npc.type === 'vampire' || npc.fullDescription === 'Ivory Wraith' || bloodless.includes(npc.per ?? '') || vampireVariants.includes(npc.per ?? '')) return result;
      const name = V.npc[V.npcrow.indexOf(slot)] ?? npc.fullDescription;
      if (name && (V.ivoryWraith?.mimic?.npc === name || (setup.NPCNameList.includes(name) && core.npc.Transformation.level(name, 'vampire') > 0))) return result;

      vampire.blood += 20;
      return result;
    },
    ':storyinit'
  );

  macro.before(
    'setnewtarget',
    () => {
      if (V.mouthaction === action && V.mouthtarget === V.oldtarget) V.mouthaction = 'rest';
    },
    ':storyinit'
  );

  // 只有原版咬击成功才会执行此宏。被耳史莱姆阻止时不留记忆，也不补血。
  macro.after(
    'actionshandbite',
    function () {
      if (T.drinkTarget !== V.mouthtarget) return;
      delete T.drinkTarget;
      V.mouthactiondefault = 'rest';
      const victim = target();
      if (!victim || (victim.name && !vampire.donors.bitten(victim.name, true))) return;
      victim.npc.deadwood_reblooms_drained = true;
      vampire.feed(100);
      vampire.witness.combat('bite', victim.name);
      new core.SugarCube.Wikifier(this.output, lanSwitch(' You swallow a mouthful of <span class="red">blood</span>.', '你咽下一口<span class="red">鲜血</span>。'));
    },
    ':storyinit'
  );
}
