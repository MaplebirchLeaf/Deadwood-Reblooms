/** 可送的菜肴和水果沿用原版库存，已预留的份额继续留给果园。 */
export default class Gifts {
  public constructor(
    protected readonly core: typeof maplebirch,
    private readonly recipient: 'Mason' | 'Remy' | 'Wren',
    private readonly present: () => boolean
  ) {}

  public get list(): string[] {
    if (!this.present() || window.pcAreArmsBound('both') || V.daily.giftedFood[this.recipient] !== undefined) return [];
    const inventory = this.core.get('Countryside')?.inventory;
    return Object.keys(setup.foodstuff).filter(type => {
      const { category } = setup.foodstuff[type];
      return (category === 'dish' || category === 'fruit') && (inventory?.balance(type).spare ?? V.foodstuff[type]?.amount ?? 0) > 0;
    });
  }

  public give(type: string): boolean {
    if (this.core.passage.title !== `Deadwood Reblooms ${this.recipient} Gift` || !this.list.includes(type)) return false;
    V.gift = type;
    this.core.SugarCube.Wikifier.wikifyEval(`<<give_gift "${this.recipient}">>`);
    return true;
  }
}
