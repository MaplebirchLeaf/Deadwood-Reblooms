export default class Mason {
  public static readonly outfits = {
    teacher: 'deadwood-reblooms:teacher',
    maleSchoolSwim: 'deadwood-reblooms:swim-school-shorts',
    femaleSchoolSwim: 'deadwood-reblooms:swim-school-suit',
    townTrack: 'deadwood-reblooms:tracksuit',
    divingSuit: 'deadwood-reblooms:swim-diving',
    get neutralSwim(): string {
      const title = maplebirch.passage.title;
      if (title.startsWith('Deadwood Reblooms Company Mason') && Weather.isFrozen('lake')) return Mason.outfits.divingSuit;
      if (title === 'Lake Underwater' || ['Lake Mason Reassure', 'Lake Mason Thank', 'Lake Mason Angry'].includes(title)) return Mason.outfits.divingSuit;
      if (title.startsWith('Lake Mason') && Memories.Mason.has('pcCaughtMasonSwimmingNaked')) return 'naked';
      if (V.location === 'park') return Mason.outfits.townTrack;
      if (V.location === 'pool' && V.swimall === 1 && (title.startsWith('School Pool Locker') ? Time.hour >= 14 : V.poolroomstate === 'own')) return 'naked';
      return C.npc.Mason.pronoun === 'm' ? 'deadwood-reblooms:swim-speedo' : 'deadwood-reblooms:swim-one-piece';
    }
  };

  public static style(npc: typeof C.npc.Mason): void {
    npc.hair_side_type = npc.gender === 'm' ? 'neat' : 'ponytail';
    npc.hair_fringe_type = 'ringlet curl';
    npc.hair_sides_length = 400;
    npc.hair_fringe_length = 200;
  }
}
