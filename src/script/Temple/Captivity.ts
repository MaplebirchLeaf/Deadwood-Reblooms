import Invitations from '@/module/DeadwoodReblooms/Invitations';
export default function Captivity(core: typeof maplebirch): void {
  // 原版强制事件可在耗时行动中途接管流程，不能把未结束的记录带回安全屋。
  core.dynamic.State.add('gate', 'deadwood-reblooms-kiln-interrupted', {
    cond: () => !!V.Temple?.captivity.origin && !V.Temple.captivity.outcome && !core.passage.title.startsWith('Deadwood Reblooms Temple Kiln '),
    action: () => core.get('Temple')!.captivity.finish('cultInterrupted')
  });

  // 两人的日常菜单也会播放告别对白。重逢结束后再原地展开菜单。
  const { captivity } = core.get('Temple')!;
  for (const [macro, name, places] of [
    ['robinoptions', 'Robin', ["Robin's Room Entrance", 'Robin Options']],
    ['sydneyOptions', 'Sydney', ['Temple Sydney', 'Library Rental Counter']]
  ] as const) {
    core.tool.macro.wrap(macro, function (next) {
      if (!V.Temple?.captivity.outcome || V.nextPassage || V.nextPassageCheck || this.args[0] === 'deadwood-reblooms-resume') return next();
      const menu = places.some(place => place === V.passage);
      if (menu && !Invitations.present(name)) return next();
      if (menu && captivity.reunion(name)) {
        $(this.output).wiki(`<div id="deadwood-reblooms-kiln-meeting"><<deadwood-reblooms-kiln-meeting "${name}" "${macro}">></div>`);
        return;
      }
      if (V.Temple.captivity.companion !== name && Invitations.available(name)) $(this.output).wiki(`<<deadwood-reblooms-cult-reunion "${name}">>`);
      return next();
    });
  }
  core.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-cult-reunion "notice"', passage: 'Domus Street' },
    { widget: 'deadwood-reblooms-cult-reunion "Avery"', passage: 'Avery Date Order' },
    { widget: 'deadwood-reblooms-cult-reunion "Harper"', passage: "Doctor Harper's Office" },
    { widget: 'deadwood-reblooms-cult-reunion "Remy"', passage: 'Mansion Party Remy Greet' }
  );

  // 原版统计按原因键查表，不把当前语言的句子写入存档。
  const labels = () => {
    Object.assign(setup.badEndReasonText, {
      cult_kiln: lanSwitch('Captured at the old lime kiln', '在旧石灰窑被俘'),
      cult_ritual: lanSwitch('Caught interrupting a ritual', '打断仪式时被俘'),
      cult_breach: lanSwitch('Overcome at the breach', '在裂口前失手'),
      cult_night_raven: lanSwitch('Stripped of your seat', '被逐出席间'),
      cultDig: lanSwitch('Dug through the wall', '挖穿窑壁'),
      cultLock: lanSwitch('Picked the lock', '撬锁脱身'),
      cultFreight: lanSwitch('Escaped on a lorry', '搭夜车逃脱'),
      cultTransfer: lanSwitch('Escaped on the way out', '转送途中逃脱'),
      cultRescue: lanSwitch('Rescued by the temple', '被神殿救出'),
      cultWraith: lanSwitch('Escaped in the flood', '趁水涌入时逃脱'),
      cultDeception: lanSwitch('Tricked the guard', '骗过看守'),
      cultFarm: lanSwitch('Taken to the farm', '被转送到农场'),
      cultResistance: lanSwitch('Interrupted the sacrifice', '打断献祭'),
      cultFinalSacrifice: lanSwitch('Sacrificed under the blood moon', '在血月下被献祭'),
      cultHospital: lanSwitch('Taken to hospital', '被送往医院'),
      cultInterrupted: lanSwitch('Left the kiln', '离开石灰窑')
    });
  };
  core.once(':storyinit', () => {
    labels();
    core.on(':language', labels);
  });
}
