export default function Grant(core: typeof maplebirch): void {
  core.npc.add(
    {
      nam: 'Grant',
      fullDescription: 'Grant',
      adult: 1,
      teen: 0,
      age: 39,
      title: 'detective',
      description: 'detective',
      hairColour: 'black',
      eyeColour: 'hazel',
      hair_side_type: 'short',
      hair_fringe_type: 'swept back',
      hair_sides_length: 100,
      hair_fringe_length: 50
    },
    { love: { maxValue: 100 }, loveAlias: ['Trust', '信任'], loveInterest: false, memories: ['cooperating'] },
    { Grant: { EN: 'Grant', CN: '格兰特' }, detective: { EN: 'detective', CN: '警探' } }
  );
  core.npc.Schedule.set('Grant', schedule => {
    schedule.at(0, 'grant_home');
    schedule.when(date => date.hour >= 8 && date.hour < 18, 'police_station');
  });
  core.tool.addTo('NPCinit', 'deadwood-reblooms-grant-introduction');
  if (core.get('NPCSidebarPortrait'))
    core.tool.onInit(() => {
      const { wardrobe } = core.npc.Clothes;
      wardrobe.base('Grant', clothes => wardrobe.put(clothes, C.npc.Grant.pronoun === 'm' ? 'deadwood-reblooms:male-underwear' : 'deadwood-reblooms:female-underwear'));
      wardrobe.wear('Grant', '*', 'deadwood-reblooms:business-suit');
    });
}
