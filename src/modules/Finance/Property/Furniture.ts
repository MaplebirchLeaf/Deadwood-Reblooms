import Wardrobe from '../../Equipment/Wardrobe';
import paperhangings from '../../../assets/finance/property/paperhangings.json';
import type RealEstate from './RealEstate';
import type Finance from '../../Finance';

type PaperKind = 'poster' | 'wallpaper';
export type FurnitureKind = PaperKind | 'bed' | 'table' | 'chair' | 'desk' | 'wardrobe' | 'decoration' | 'windowsill';
type FurnitureItem = { id: string; name: string; nameCap: string; cost: number; type: string[]; category: string[]; iconFile: string; description?: string; showCheck?: string; tier?: number };

interface Room {
  EN: string;
  CN: string;
  kinds: FurnitureKind[];
}

const rooms = {
  bedroom: { EN: 'Bedroom', CN: '主卧', kinds: ['bed', 'wardrobe', 'decoration', 'windowsill', 'poster', 'wallpaper'] },
  sitting: { EN: 'Sitting room', CN: '起居室', kinds: ['table', 'chair', 'decoration', 'wallpaper'] },
  study: { EN: 'Study', CN: '书房', kinds: ['desk', 'chair', 'decoration', 'windowsill'] },
  guest: { EN: 'Guest room', CN: '客房', kinds: ['bed', 'wardrobe', 'chair'] },
  reception: { EN: 'Dining room', CN: '餐室', kinds: ['table', 'chair', 'decoration', 'wallpaper'] },
  outdoor: { EN: 'Outside', CN: '屋外', kinds: ['table', 'chair', 'decoration'] }
} satisfies Record<string, Room>;

export type FurnitureRoom = keyof typeof rooms;
type Hanging = { design: string; custom: boolean };
type RoomFurniture = Partial<Record<Exclude<FurnitureKind, PaperKind>, string> & Record<PaperKind, Hanging>>;

export interface FurnitureState {
  bed_id: string | null;
  wardrobe_id: string | null;
  furnishings?: Partial<Record<FurnitureKind, string>>;
  paperhangings?: Partial<Record<PaperKind, Hanging>>;
  room_furnishings?: Partial<Record<FurnitureRoom, RoomFurniture>>;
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

  public rooms(id: string): (Room & { id: FurnitureRoom })[] {
    const property = this.estate.config(id);
    if (!property) return [];
    const upgrades = this.estate.state.management[id]?.upgrades ?? [];
    const has = (room: string) => property.extensions.some(extension => extension.id === room && (extension.cost === 0 || upgrades.includes(extension.id)));
    const available = { bedroom: true, sitting: true, study: !!property.rooms.desk || has('study'), guest: !!property.rooms.guest, reception: has('reception'), outdoor: true };
    return (Object.keys(rooms) as FurnitureRoom[]).filter(room => available[room]).map(room => ({ id: room, ...rooms[room] }));
  }

  private legacyRoom(id: string, kind: FurnitureKind): FurnitureRoom {
    if (kind === 'desk' || (kind === 'chair' && this.rooms(id).some(room => room.id === 'study'))) return 'study';
    if (kind === 'table' || kind === 'chair') return 'sitting';
    return 'bedroom';
  }

  public get(id: string, kind: FurnitureKind, room = this.legacyRoom(id, kind)): FurnitureItem | null {
    const property = this.estate.config(id);
    if (!property) return null;
    const state = this.estate.managementFor(id);
    const legacy = room === this.legacyRoom(id, kind);
    if (kind === 'poster' || kind === 'wallpaper') {
      const hanging = state.room_furnishings?.[room]?.[kind] ?? (legacy ? state.paperhangings?.[kind] : undefined);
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
    let installed = state.room_furnishings?.[room]?.[kind];
    if (!installed && legacy) {
      installed = state.furnishings?.[kind];
      if (!installed && kind === 'bed') installed = state.bed_id ?? property.bed_id;
      if (!installed && kind === 'wardrobe') installed = state.wardrobe_id ?? property.wardrobe_id;
      if (!installed && kind === 'desk' && this.rooms(id).some(entry => entry.id === 'study')) installed = 'desk';
    }
    if (!installed) return null;
    const item = window.Furniture.get(installed, true);
    return item ? { ...this.translate(installed, item as FurnitureItem), id: installed, category: [] } : null;
  }

  public complete(id: string): boolean {
    const property = this.estate.config(id);
    if (!property || !this.estate.owns(id)) return false;
    const kinds: FurnitureKind[] = ['bed', 'wardrobe', 'table', 'chair', 'decoration'];
    if (this.get(id, 'desk')) kinds.push('desk');
    return kinds.every(kind => this.get(id, kind) !== null || (kind === 'chair' && this.get(id, kind, 'sitting') !== null));
  }

  public doubleBed(id: string): boolean {
    return this.get(id, 'bed')?.type.includes('double') === true;
  }

  public offers(id: string, kind: FurnitureKind, room = this.legacyRoom(id, kind)): { id: string; item: FurnitureItem; cost: number }[] {
    if (!this.rooms(id).some(entry => entry.id === room && entry.kinds.includes(kind))) return [];
    const current = this.get(id, kind, room);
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

  public install(id: string, kind: FurnitureKind, itemId: string, design?: string, room = this.legacyRoom(id, kind)): boolean {
    if (!this.estate.canVisit(id)) return false;
    const offer = this.offers(id, kind, room).find(item => item.id === itemId);
    if (!offer || !this.finance.canPay(offer.cost, 'furniture')) return false;
    const management = this.estate.managementFor(id);
    const placement = ((management.room_furnishings ??= {})[room] ??= {});
    if (kind === 'poster' || kind === 'wallpaper') {
      const custom = itemId === 'custom';
      const name = custom
        ? this.core.host.sugarcube
            .require()
            .Util.escape(String(design ?? '').trim() || lanSwitch('a custom design', '定制图案'))
            .replaceAll('[', '&#91;')
            .replaceAll(']', '&#93;')
        : itemId;
      placement[kind] = { design: name, custom };
      return true;
    }
    placement[kind] = itemId;
    return true;
  }

  public openWardrobe(): void {
    const property = this.estate.current;
    if (!property || !this.estate.owns(property.id) || !V.wardrobes) return;
    const key = `deadwood_${property.id}`;
    const name = lanSwitch(property.name.EN, property.name.CN);
    const furniture = this.get(property.id, 'wardrobe');
    const space = furniture?.type.includes('organiser') ? 40 : furniture?.type.includes('spacious') ? 30 : 20;
    const wardrobe = Wardrobe.open(key, name, space, true);
    // 拍卖曾锁住过这个衣柜，再次买下同一处房产时，保留衣物并恢复使用权。
    Object.assign(wardrobe, { unlocked: true, name, space });
  }
}
