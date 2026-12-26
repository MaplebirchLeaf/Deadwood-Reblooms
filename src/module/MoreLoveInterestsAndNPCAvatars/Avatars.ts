import avatarProfiles, { avatarBasePath } from './Profiles';

export interface NPCData {
  nam: string;
  pronoun?: string;
  love?: number;
  lust?: number;
  dom?: number;
  trauma?: number;
  rage?: number;
  purity?: number;
  corruption?: number;
  state?: string;
  hairColour?: string;
  skincolour?: number;
  skinType?: string;
  clothes?: {
    upper?: { name?: string };
    lower?: { name?: string };
  };
}

interface AvatarStates {
  default: string;
  loved?: string;
  disliked?: string;
  dominant?: string;
  submissive?: string;
  lustful?: string;
}

export interface AvatarLayers {
  readonly base: string;
  readonly infront?: string;
  readonly fallback?: string;
  readonly infrontFallback?: string;
}

export interface AvatarProfile {
  readonly folder: string;
  readonly gendered?: boolean;
  readonly skin?: boolean;
  readonly skinExcluded?: readonly string[];
  readonly states?: AvatarStates;
  readonly layers?: (npc: NPCData) => AvatarLayers;
  readonly mimic?: boolean | ((npc: NPCData, expression: 'iwr' | 'iwb') => AvatarLayers);
  readonly accessory?: (npc: NPCData, expression: string) => string | undefined;
  readonly stateResolver?: (npc: NPCData) => string;
}

export default class NPCAvatars {
  public avatar(name: string): HTMLElement | undefined {
    const npc = C.npc[name];
    const profile = avatarProfiles[name];
    if (!npc || !profile) return undefined;

    const layers = profile.layers?.(npc) ?? this.layers(npc, profile);
    const file = layers.base.slice(layers.base.lastIndexOf('/') + 1);
    const useSkin = profile.skin && this.dark(npc) && !profile.skinExcluded?.includes(file.replace(/(?:-[mf])?\.png$/, ''));
    return this.render(layers, useSkin ? npc : undefined);
  }

  public mimic(): HTMLElement | undefined {
    const name = V.ivoryWraith.mimic.npc;
    const npc = C.npc[name];
    const profile = avatarProfiles[name];
    if (!npc || !profile?.mimic) return undefined;

    const expression = V.ivoryWraith.state === 'haunt' ? 'iwr' : 'iwb';
    if (typeof profile.mimic === 'function') return this.render(profile.mimic(npc, expression));
    return this.image(this.path(npc, profile, expression));
  }

  private layers(npc: NPCData, profile: AvatarProfile): AvatarLayers {
    const expression = this.state(npc, profile);
    return {
      base: this.path(npc, profile, expression),
      infront: profile.accessory?.(npc, expression),
      fallback: this.path(npc, profile, profile.states?.default)
    };
  }

  private dark(npc: NPCData): boolean {
    return npc.skinType !== 'ghost' && typeof npc.skincolour === 'number' && npc.skincolour >= 70 && npc.skincolour <= 100;
  }

  private state(npc: NPCData, profile: AvatarProfile): string {
    if (profile.stateResolver) return profile.stateResolver(npc);
    const { states } = profile;
    if (!states) return 'default';
    const love = npc.love ?? 0;
    const lust = npc.lust ?? 0;
    const dom = npc.dom ?? 0;
    if (lust >= 60 && states.lustful) return states.lustful;
    if (dom >= Number(V.npcdomhigh ?? 50) && states.dominant) return states.dominant;
    if (love >= 50 && states.loved) return states.loved;
    if (dom <= Number(V.npcdomlow ?? -50) && states.submissive) return states.submissive;
    if (love <= Number(V.npclovelow ?? 0) && states.disliked) return states.disliked;
    return states.default;
  }

  private path(npc: NPCData, profile: AvatarProfile, expression?: string): string {
    const gender = profile.gendered === false ? '' : npc.pronoun === 'm' ? '-m' : '-f';
    return `${avatarBasePath}/${profile.folder}/${expression || 'default'}${gender}.png`;
  }

  private render({ base, infront, fallback, infrontFallback }: AvatarLayers, npc?: NPCData): HTMLElement {
    const baseImg = this.image(base, 'icon', fallback);
    if (!infront && !npc) return baseImg;
    const container = document.createElement('span');
    container.className = 'icon-container';
    container.append(baseImg);
    if (npc) {
      const skinPath = (path: string): string => path.replace(`${avatarBasePath}/`, `${avatarBasePath}-skin/`);
      const skinImg = this.image(skinPath(base), 'icon infront', fallback ? skinPath(fallback) : undefined);
      skinImg.style.filter = setup.colours.getSkinToneCSSFilter(npc);
      container.append(skinImg);
    }
    if (infront) container.append(this.image(infront, 'icon infront', infrontFallback));
    return container;
  }

  private image(path: string, className = 'icon', fallback?: string): HTMLImageElement {
    const img = new Image();
    img.className = className;
    img.alt = '';
    const load = async (): Promise<void> => {
      for (const source of fallback && fallback !== path ? [path, fallback] : [path]) {
        try {
          const loaded = await loadImage(source);
          if (typeof loaded === 'string') {
            img.src = loaded;
            return;
          }
        } catch {}
      }
      img.hidden = true;
      console.warn('头像图片无法加载：', path);
    };
    void load();
    return img;
  }
}
