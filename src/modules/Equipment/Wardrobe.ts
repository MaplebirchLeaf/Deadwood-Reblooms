export default class Wardrobe {
  public static open(key: string, name: string, space: number, shopSend: boolean) {
    const wardrobes = V.wardrobes as Record<string, Record<string, unknown>>;
    const wardrobe = (wardrobes[key] ??= {
      ...Object.fromEntries(setup.clothes_all_slots.map((slot: string) => [slot, []])),
      name,
      space,
      shopSend,
      unlocked: true,
      isolated: true,
      transfer: true,
      locationRequirement: []
    });
    V.wardrobe_location = key;
    return wardrobe;
  }
}
