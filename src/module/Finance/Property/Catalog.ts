import propertiesSource from '@/assets/Finance/property/properties.yaml';

type PropertyId = string;
export type LocalizedText = { EN: string; CN: string };

// YAML 是房源的唯一静态来源。价格和租金均以便士计，rooms 的数字是楼层编号。
interface PropertyFloor {
  name: LocalizedText;
  description: LocalizedText;
}

export interface Property {
  id: PropertyId;
  street: string;
  street_name: LocalizedText;
  tenure?: 'company';
  location?: string;
  price: number;
  restoration_days?: number;
  weekly_rent_percent: number;
  resident_capacity: number;
  guest_rooms?: number;
  bed_id: string;
  wardrobe_id: string;
  name: LocalizedText;
  entry_label: LocalizedText;
  mirror_label: LocalizedText;
  // 庭院、阳台的门从哪一处打开，不用楼层号推断动线。
  outdoor_access: 'sitting' | 'landing' | 'lounge';
  description: LocalizedText;
  floors: PropertyFloor[];
  rooms: Record<'bedroom' | 'bathroom' | 'kitchen' | 'outdoor', number> & Partial<Record<'desk' | 'guest' | 'balcony', number>>;
  extensions: {
    id: 'lounge' | 'study' | 'pool' | 'pool_heating' | 'garage' | 'wine_cellar' | 'cinema' | 'reception' | 'staff_room' | 'greenhouse';
    icon: string;
    floor: number;
    access: 'sitting' | 'landing' | 'bedroom' | 'outdoor' | 'lounge';
    inline?: boolean;
    cost: number;
    upkeep: number;
    name: LocalizedText;
    description: LocalizedText;
    requires?: 'pool';
    outdoor?: boolean;
    parking?: { bicycle: number; motorcycle: number; motor_vehicle: number };
  }[];
  interior: {
    bedroom_label: LocalizedText;
    bedroom: LocalizedText;
    bathroom: LocalizedText;
    kitchen_label: LocalizedText;
    kitchen: LocalizedText;
    outdoor_label: LocalizedText;
    outdoor: LocalizedText;
    outdoor_view: LocalizedText;
    balcony_label?: LocalizedText;
    balcony?: LocalizedText;
    balcony_view?: LocalizedText;
    guest?: LocalizedText;
    renovated: LocalizedText;
  };
}

export default maplebirch.yaml.load(propertiesSource) as readonly Property[];
