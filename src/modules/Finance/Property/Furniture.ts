import paperhangings from '../../../assets/finance/property/paperhangings.json';
import type RealEstate from './RealEstate';
import type Finance from '../../Finance';

type PaperKind = 'poster' | 'wallpaper';
export type FurnitureKind = PaperKind | 'bed' | 'table' | 'chair' | 'desk' | 'wardrobe' | 'decoration' | 'windowsill';
type FurnitureItem = { id: string; name: string; nameCap: string; cost: number; type: string[]; category: string[]; iconFile: string; description?: string; showCheck?: string; tier?: number };

export interface FurnitureState {
  bed_id: string | null;
  wardrobe_id: string | null;
  furnishings?: Partial<Record<FurnitureKind, string>>;
  paperhangings?: Partial<Record<PaperKind, { design: string; custom: boolean }>>;
}

export default class PropertyFurniture {
  public constructor(
    private readonly estate: RealEstate,
    private readonly finance: Finance,
    private readonly core: typeof maplebirch
  ) {}

  /** 原版家具数据可能来自中文本体，按稳定 ID 读取当前语言，保留未识别的其他模组家具。 */
  private translate(id: string, item: FurnitureItem): FurnitureItem {
    const result = { ...item };
    for (const field of ['nameCap', 'description'] as const) {
      const key = `deadwood-reblooms:finance:furniture:${id}:${field}`;
      if (this.core.services.translator.has(key)) result[field] = this.core.t(key);
      else if (result[field]) result[field] = this.core.auto(result[field]);
    }
    return result;
  }

  public get(id: string, kind: FurnitureKind): FurnitureItem | null {
    const property = this.estate.properties.find(item => item.id === id);
    if (!property) return null;
    const state = this.estate.managementFor(id);
    if (kind === 'poster' || kind === 'wallpaper') {
      const hanging = state.paperhangings?.[kind];
      const template = window.Furniture.get(kind, true);
      if (!hanging || !template) return null;
      const label = !hanging.custom ? (paperhangings[kind] as Record<string, { EN: string; CN: string }>)[hanging.design] : undefined;
      const name = label ? lanSwitch(label.EN, label.CN) : hanging.design;
      const iconFile =
        kind === 'poster'
          ? (this.core.get('MoreLoveInterestsAndNPCAvatars')?.icon(hanging.design, !hanging.custom) ?? (hanging.custom ? 'poster' : `poster-${hanging.design}`))
          : hanging.custom
            ? 'wallpaper-custom'
            : `wallpaper-${hanging.design.replaceAll(' ', '-')}`;
      return { ...template, id: hanging.custom ? 'custom' : hanging.design, name, nameCap: name, iconFile, description: undefined, category: [kind] };
    }
    const desk = property.rooms.desk || property.extensions.some(extension => extension.id === 'study' && (extension.cost === 0 || state.upgrades.includes(extension.id)));
    const installed =
      state.furnishings?.[kind] ?? (kind === 'bed' ? (state.bed_id ?? property.bed_id) : kind === 'wardrobe' ? (state.wardrobe_id ?? property.wardrobe_id) : kind === 'desk' && desk ? 'desk' : null);
    if (!installed) return null;
    const item = window.Furniture.get(installed, true);
    return item ? { ...this.translate(installed, item as FurnitureItem), id: installed, category: [] } : null;
  }

  public complete(id: string): boolean {
    const property = this.estate.properties.find(item => item.id === id);
    if (!property || !this.estate.owns(id)) return false;
    const kinds: FurnitureKind[] = ['bed', 'wardrobe', 'table', 'chair', 'decoration'];
    if (this.get(id, 'desk')) kinds.push('desk');
    return kinds.every(kind => this.get(id, kind) !== null);
  }

  public doubleBed(id: string): boolean {
    return this.get(id, 'bed')?.type.includes('double') === true;
  }

  public offers(id: string, kind: FurnitureKind): { id: string; item: FurnitureItem; cost: number }[] {
    const property = this.estate.properties.find(item => item.id === id);
    if (!property || (kind === 'desk' && !this.get(id, 'desk'))) return [];
    const current = this.get(id, kind);
    if (kind === 'poster' || kind === 'wallpaper') {
      const template = window.Furniture.get(kind, true);
      if (!template) return [];
      const cost = window.Furniture.setPrice(template.cost);
      const offers = Object.entries(paperhangings[kind])
        .filter(([design]) => design !== current?.id)
        .map(([design, label]) => ({
          id: design,
          cost,
          item: {
            ...template,
            id: design,
            category: [kind],
            name: lanSwitch(label.EN, label.CN),
            nameCap: lanSwitch(label.EN, label.CN),
            description: undefined,
            iconFile: `${kind}-${design.replaceAll(' ', '-')}`
          }
        }));
      if (Time.dayState !== 'night')
        offers.push({
          id: 'custom',
          cost: cost * 2,
          item: {
            ...template,
            id: 'custom',
            category: [kind],
            name: lanSwitch('Custom design', '定制图案'),
            nameCap: lanSwitch('Custom design', '定制图案'),
            description: undefined,
            iconFile: kind === 'wallpaper' ? 'wallpaper-custom' : 'poster'
          }
        });
      return offers;
    }
    // notBedroom 只限制原版孤儿院卧室，自购房仍可选购双人床。
    const stock = setup.furniture as Map<string, FurnitureItem>;
    return Array.from(stock.entries())
      .filter(([key, item]) => item.category.includes(kind) && !item.type.includes('starter') && key !== current?.id && item.showCheck !== 'disabled')
      .filter(([, item]) => item.showCheck !== 'isWardrobeHigherTier' || (item.tier ?? 0) > (current?.tier ?? 0))
      .map(([key, item]) => ({ id: key, item: this.translate(key, item), cost: window.Furniture.setPrice(item.cost) }));
  }

  public install(id: string, kind: FurnitureKind, itemId: string, design?: string): boolean {
    if (!this.estate.owns(id) || this.estate.managementFor(id).rented || this.estate.isFrozen(id)) return false;
    const offer = this.offers(id, kind).find(item => item.id === itemId);
    if (!offer || !this.finance.canPay(offer.cost, 'furniture')) return false;
    const management = this.estate.managementFor(id);
    if (kind === 'poster' || kind === 'wallpaper') {
      const custom = itemId === 'custom';
      const name = custom
        ? this.core.host.sugarcube
            .require()
            .Util.escape(String(design ?? '').trim() || lanSwitch('a custom design', '定制图案'))
            .replaceAll('[', '&#91;')
            .replaceAll(']', '&#93;')
        : itemId;
      management.paperhangings ??= {};
      management.paperhangings[kind] = { design: name, custom };
      return true;
    }
    management.furnishings ??= {};
    management.furnishings[kind] = itemId;
    if (kind === 'bed') management.bed_id = itemId;
    if (kind === 'wardrobe') management.wardrobe_id = itemId;
    // 家具目录的默认目标只有原版住所，自购房的安装状态独立存档。
    return true;
  }

  public openWardrobe(): void {
    const property = this.estate.current;
    if (!property || !this.estate.owns(property.id) || !V.wardrobes) return;
    const key = `deadwood_${property.id}`;
    const name = lanSwitch(property.name.EN, property.name.CN);
    const wardrobes = V.wardrobes as Record<string, Record<string, unknown>>;
    wardrobes[key] ??= {
      face: [],
      feet: [],
      hands: [],
      handheld: [],
      handheld_left: [],
      head: [],
      legs: [],
      lower: [],
      neck: [],
      over_head: [],
      over_lower: [],
      over_upper: [],
      genitals: [],
      under_lower: [],
      under_upper: [],
      upper: [],
      unlocked: true,
      shopSend: true,
      transfer: true,
      isolated: true,
      locationRequirement: [],
      space: 20,
      name
    };
    // 拍卖曾锁住过这个衣柜，再次买下同一处房产时，保留衣物并恢复使用权。
    wardrobes[key].unlocked = true;
    wardrobes[key].name = name;
    const wardrobe = this.get(property.id, 'wardrobe');
    wardrobes[key].space = wardrobe?.type.includes('organiser') ? 40 : wardrobe?.type.includes('spacious') ? 30 : 20;
    V.wardrobe_location = key;
  }
}
