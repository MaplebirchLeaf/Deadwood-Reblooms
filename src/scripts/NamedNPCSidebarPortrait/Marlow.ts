import { register } from './NPCOutfitSets/Clothes';

export default function MarlowPortrait(core: typeof maplebirch): void {
  core.tool.onInit(() => {
    const wardrobe = core.npc.Clothes.wardrobe;
    wardrobe.base('Marlow', clothes => wardrobe.put(clothes, C.npc.Marlow?.gender === 'm' ? 'male_underwear' : 'female_underwear'));
    wardrobe.wear('Marlow', '*', 'dealer_uniform');
    core.get('MoreLoveInterestsAndNPCAvatars')?.avatars.add('Marlow', {
      states: { default: 'default' },
      skin: { default: 'dark-default', working: 'dark-working' },
      stateResolver: () => (core.get('LifeSimulation')?.casino.state.work_scenario != null ? 'working' : 'default')
    });
  });
  register(core, 'Marlow', ['dealer_uniform']);
}
