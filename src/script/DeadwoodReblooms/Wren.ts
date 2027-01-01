export default function Wren(maplebirch: typeof window.maplebirch): void {
  const romance = maplebirch.get('Romance');
  maplebirch.npc.add({ nam: 'Wren' }, { important: () => C.npc.Wren.trust > 0 || !!romance?.courtship.together('Wren') });
  maplebirch.npc.addStats({
    trust: {
      position: 1,
      name: () => lanSwitch('Trust', '信任'),
      value: () => T.npcData.trust,
      maxValue: 300,
      activeIcon: 'img/misc/icon/romance/trust.png',
      inactiveIcon: 'img/misc/icon/romance/trust-empty.png',
      color: 'gold',
      requirements: () => T.npcData.nam === 'Wren' && !(V.ivoryWraith.mimic.pcSawThrough && V.ivoryWraith.mimic.npc === 'Wren')
    }
  });
}
