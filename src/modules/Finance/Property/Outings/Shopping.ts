import type Outings from '../Outings';

const stores = {
  supermarket: { kind: 'food', passage: /^Supermarket$/ },
  clothes: { kind: 'clothes', passage: /^Clothing Shop$/ },
  furniture: { kind: 'furniture', passage: /^Furniture Shop(?: Papers| Catalogue)?$/ },
  toyShop: { kind: 'toy', passage: /^Toy Shop(?: Item)?$/ },
  petShop: { kind: 'pet', passage: /^Pet Shop(?: Treats(?: Buy)?| Book| Item)?$/ },
  cosmetics: { kind: 'cosmetics', passage: /^Cosmetics (?:Store|Lipstick|Eyeshadow|Mascara|Blusher|Dyes|Sunscreen)$/ },
  hairdressers: { kind: 'hair', passage: /^Hairdressers(?: Gel| Seat| Session)?$/ },
  tailor: { kind: 'tailor', passage: /^(?:Tailor Shop(?: Sewing Machine)?|Fix (?:Clothes|Lower|Outfit))$/ },
  tattoo: { kind: 'tattoo', passage: /^Tattoo (?:Parlour|Choice|Get|Bodywriting(?: Choice| Write)?)$/ },
  shopping: { kind: 'phone', passage: /^Deadwood Reblooms Phone (?:Shop|Bought)$/ }
} as const;

// 原版任务采购有专门的成交段落，可直接用作收据。
const parcels: Record<string, string> = {
  'Shop Gifts': 'presents',
  'Shop Paper': 'wrapping',
  'Shop Robin Christmas': 'gift',
  'Shop Eden Christmas': 'gift',
  'Shop Eden Valentines Buy': 'gift',
  'Shop Eden Halloween': 'gift',
  'Shop Eden Cushions Buy': 'furnishings',
  'Shop Eden Curtains Buy': 'furnishings',
  'Shop Eden Pillows Buy': 'furnishings',
  'Eden Supplies': 'supplies',
  'Eden Radio Buy': 'radio',
  'Eden Raft Buy': 'raft',
  'Shop Brothel VM': 'equipment'
};

interface Purchase {
  kind: (typeof stores)[keyof typeof stores]['kind'] | 'parcel';
  item?: string;
  category?: string;
}

export interface ShoppingVisit {
  browsed?: true;
  closed?: true;
  purchase?: Purchase;
}

export default class Shopping {
  public constructor(private readonly outings: Outings) {}

  public get parked(): boolean {
    return this.outings.parking === 'high';
  }

  public open(at = Time.date): boolean {
    return at.dayState !== 'night';
  }

  private get allowed(): boolean {
    return this.parked && !V.combat && !V.possessed && !V.eventforced && !V.nextPassage && !V.nextPassageCheck && !V.frozenValues;
  }

  public browse(): boolean {
    if (V.passage !== 'Shopping Centre' || !this.allowed || V.exposed > 0 || !this.open()) return false;
    const plan = this.outings.plan!;
    const visit = (plan.shopping ??= {});
    visit.browsed = true;
    plan.stage = 'visit';
    return true;
  }

  /** 每次约会只记最后一笔已付款的消费，供回家对白使用。 */
  public paid(source: string): void {
    if (!Object.hasOwn(stores, source) || !V.Finance?.real_estate?.outings) return;
    const plan = this.outings.plan;
    if (plan?.activity !== 'shopping' || plan.stage !== 'visit' || !plan.shopping?.browsed) return;
    const store = stores[source as keyof typeof stores];
    if (!store.passage.test(V.passage) || !this.allowed) return;
    const purchase: Purchase = { kind: store.kind };
    switch (purchase.kind) {
      case 'food':
        if (typeof T.itemInCart === 'string' && Object.hasOwn(setup.foodstuff, T.itemInCart)) purchase.item = T.itemInCart;
        break;
      case 'clothes':
        if (typeof T.temp_choice?.name === 'string') purchase.item = T.temp_choice.name;
        else purchase.item = Object.values<{ name: string; outfitSecondary?: unknown } | null>(V.tryOn?.tryingOn ?? {}).find(item => item && !item.outfitSecondary)?.name;
        break;
      case 'furniture':
        purchase.category = V.chosenFurnitureCategory;
        break;
      case 'toy':
        purchase.category = V.selectedToy?.set;
        break;
      case 'pet':
        if (V.passage === 'Pet Shop Treats') purchase.item = 'treats';
        else if (V.passage === 'Pet Shop') purchase.item = 'notebook';
        break;
    }
    plan.shopping.purchase = purchase;
  }

  public enter(title: string): boolean {
    if (!this.parked) return false;
    const mall = ['High Street', 'Shopping Centre', 'Shopping Centre Top', 'EmptyStore', 'Rebuy Shop'].includes(title);
    const changing = title === 'Changing Room' && V.wardrobeExit === 'Clothing Shop';
    const shop = Object.values(stores).some(store => store.passage.test(title));
    const parcel = Object.hasOwn(parcels, title) ? parcels[title] : undefined;
    const errand = /^(?:Shop (?:Eden|Robin)\b|Eden (?:Radio|Raft) Don't Buy$|Shopping Centre Valentines\b)/.test(title);
    if (!mall && !changing && !shop && !parcel && !errand) return false;
    const plan = this.outings.plan!;
    if (!this.open()) (plan.shopping ??= {}).closed = true;
    if (parcel && plan.shopping?.browsed) plan.shopping.purchase = { kind: 'parcel', item: parcel };
    const purchase = plan.shopping?.purchase;
    if (purchase?.kind === 'furniture' && /^Furniture Shop (?:Papers|Catalogue)$/.test(title) && typeof V.boughtfurniturename === 'string') {
      purchase.item = V.boughtfurniturename;
    }
    return true;
  }

  public return(): void {
    const plan = this.outings.plan!;
    const visit = (plan.shopping ??= {});
    if (!this.open()) visit.closed = true;
    plan.enjoyed = !!visit.browsed;
  }
}
