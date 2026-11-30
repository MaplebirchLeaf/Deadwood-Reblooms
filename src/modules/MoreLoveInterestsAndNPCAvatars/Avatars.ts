import avatarProfiles from './Profiles';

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

export interface AvatarOverlay {
  readonly src: string;
  readonly replace?: boolean;
  readonly hideAccessory?: boolean;
}

export interface AvatarProfile {
  readonly folder?: string;
  readonly prefix?: string;
  readonly gendered?: boolean;
  readonly skin?: boolean | Readonly<Record<string, string>>;
  readonly skinExcluded?: readonly string[];
  readonly states?: Partial<AvatarStates>;
  readonly layers?: (npc: NPCData) => AvatarLayers;
  readonly mimic?: (npc: NPCData, state: 'iwr' | 'iwb') => AvatarLayers;
  readonly accessory?: (state: string) => string | undefined;
  readonly stateResolver?: (npc: NPCData) => string;
  readonly mimicFolder?: string;
}

interface AvatarOptions {
  readonly basePath?: string;
  readonly defaults?: boolean;
  readonly loved?: number;
  readonly lustful?: number;
  readonly load?: (path: string) => Promise<string | undefined>;
}

class NPCAvatars {
  private readonly custom = new Map<string, AvatarProfile>();
  private readonly overlays = new Map<string, (npc: NPCData, source: string) => AvatarOverlay | undefined>();
  private static readonly avatarBasePath = 'img/misc/icon/social';
  static readonly avatarProfiles = avatarProfiles;

  public constructor(private readonly options: AvatarOptions = {}) {}

  private profile(name: string): AvatarProfile | undefined {
    const profile = this.custom.get(name) ?? (this.options.defaults === false ? undefined : NPCAvatars.avatarProfiles[name]);
    return profile && { ...profile, folder: profile.folder ?? name.toLowerCase().replaceAll(' ', '-') };
  }

  public avatar(name = String(T.npc ?? '')): HTMLElement | undefined {
    const npc = V.NPCName.find((entry: NPCData) => entry.nam === name) as NPCData | undefined;
    if (!npc) return undefined;
    const profile = this.profile(npc.nam);
    if (!profile) return undefined;
    const layers = this.layers(npc, profile);
    const file = layers.base.slice(layers.base.lastIndexOf('/') + 1);
    const useSkin = profile.skin === true && this.dark(npc) && !profile.skinExcluded?.includes(file.replace(/(?:-[mf])?\.png$/, ''));
    return this.render(layers, this.overlays.get(name)?.(npc, layers.base), useSkin ? npc : undefined);
  }

  public add(name: string, profile: AvatarProfile): void {
    this.custom.set(name, profile);
  }

  public overlay(name: string, resolve: (npc: NPCData, source: string) => AvatarOverlay | undefined): void {
    this.overlays.set(name, resolve);
  }

  /** 移除扩展配置，恢复内置头像。 */
  public remove(name: string): void {
    this.custom.delete(name);
    this.overlays.delete(name);
  }

  private layers(npc: NPCData, profile: AvatarProfile): AvatarLayers {
    // 少数角色按发色、装束或形态选择图层，其他角色按关系状态选单张表情图。
    const customLayers = profile.layers?.(npc);
    if (customLayers) {
      return {
        base: this.asset(customLayers.base),
        infront: customLayers.infront ? this.asset(customLayers.infront) : undefined,
        fallback: customLayers.fallback ? this.asset(customLayers.fallback) : undefined,
        infrontFallback: customLayers.infrontFallback ? this.asset(customLayers.infrontFallback) : undefined
      };
    }

    const state = this.state(npc, profile) ?? 'default';
    const variant = typeof profile.skin === 'object' && this.dark(npc) ? profile.skin[state] : undefined;
    const accessory = profile.accessory?.(state);
    return {
      base: this.path(npc, profile, variant ?? state),
      infront: accessory ? this.asset(accessory) : undefined,
      fallback: this.path(npc, profile, profile.states?.default)
    };
  }

  private dark(npc: NPCData): boolean {
    return npc.skinType !== 'ghost' && typeof npc.skincolour === 'number' && npc.skincolour >= 70 && npc.skincolour <= 100;
  }

  private state(npc: NPCData, profile: AvatarProfile): string | undefined {
    if (profile.stateResolver) return profile.stateResolver(npc);
    const states: AvatarStates = profile.states
      ? { default: 'default', ...profile.states }
      : { default: 'default', lustful: 'lustful', dominant: 'dominant', loved: 'loved', submissive: 'submissive', disliked: 'disliked' };
    const love = npc.love ?? 0;
    const lust = npc.lust ?? 0;
    const dom = npc.dom ?? 0;
    if (lust >= (this.options.lustful ?? 60) && states.lustful) return states.lustful;
    if (dom >= Number(V.npcdomhigh ?? 50) && states.dominant) return states.dominant;
    if (love >= (this.options.loved ?? 50) && states.loved) return states.loved;
    if (dom <= Number(V.npcdomlow ?? -50) && states.submissive) return states.submissive;
    if (love <= Number(V.npclovelow ?? 0) && states.disliked) return states.disliked;
    return states.default;
  }

  private path(npc: NPCData, profile: AvatarProfile, state: string | undefined): string {
    const gender = profile.gendered === false ? '' : npc.pronoun === 'm' ? 'm' : 'f';
    const file = [profile.prefix, state || 'default', gender].filter(Boolean).join('-');
    return `${this.options.basePath ?? NPCAvatars.avatarBasePath}/${profile.folder}/${file}.png`;
  }

  private asset(path: string): string {
    const root = `${NPCAvatars.avatarBasePath}/`;
    return this.options.basePath && path.startsWith(root) ? `${this.options.basePath}/${path.slice(root.length)}` : path;
  }

  public mimic(): DocumentFragment | undefined {
    const name = String(V.wraith?.mimic ?? '');
    if (!name) return undefined;
    const npc = V.NPCName.find((entry: NPCData) => entry.nam === name) as NPCData | undefined;
    if (!npc) return undefined;

    const fragment = document.createDocumentFragment();
    const wraithState = V.wraith.state === 'haunt' ? 'iwr' : 'iwb';
    const profile = this.profile(name);
    if (!profile) return undefined;

    const customMimic = profile.mimic?.(npc, wraithState);
    if (customMimic) {
      fragment.append(
        this.render({
          base: this.asset(customMimic.base),
          infront: customMimic.infront ? this.asset(customMimic.infront) : undefined,
          fallback: customMimic.fallback ? this.asset(customMimic.fallback) : undefined,
          infrontFallback: customMimic.infrontFallback ? this.asset(customMimic.infrontFallback) : undefined
        })
      );
      return fragment;
    }

    const folder = profile.mimicFolder;
    if (!folder) return undefined;
    const path = `${this.options.basePath ?? NPCAvatars.avatarBasePath}/${folder}/${wraithState}-${npc.pronoun === 'm' ? 'm' : 'f'}.png`;
    fragment.append(this.render({ base: path }));
    return fragment;
  }

  private render({ base, infront, fallback, infrontFallback }: AvatarLayers, overlay?: AvatarOverlay, npc?: NPCData): HTMLElement {
    if (overlay?.replace) return this.image(overlay.src, 'icon', base);
    const baseImg = this.image(base, 'icon', fallback);
    const root = this.options.basePath ?? NPCAvatars.avatarBasePath;
    const skin = !!npc && base.startsWith(`${root}/`);
    if (!infront && !overlay && !skin) return baseImg;
    const container = document.createElement('span');
    container.className = 'icon-container';
    container.append(baseImg);
    if (skin) {
      const skinPath = (path: string): string => path.replace(`${root}/`, `${root}-skin/`);
      const skinImg = this.image(skinPath(base), 'icon infront', fallback?.startsWith(`${root}/`) ? skinPath(fallback) : undefined);
      skinImg.style.filter = setup.colours.getSkinToneCSSFilter(npc);
      container.append(skinImg);
    }
    if (infront && !overlay?.hideAccessory) {
      const foreground = this.image(infront, 'icon infront', infrontFallback);
      container.append(foreground);
    }
    if (overlay) container.append(this.image(overlay.src, 'icon infront'));
    return container;
  }

  private image(path: string, className = 'icon', fallback?: string): HTMLImageElement {
    const img = new Image();
    img.className = className;
    img.alt = '';
    const loader = this.options.load;
    if (!loader) {
      if (fallback && fallback !== path)
        img.addEventListener(
          'error',
          () => {
            img.src = fallback;
          },
          { once: true }
        );
      img.src = path;
      return img;
    }
    const load = async (): Promise<void> => {
      for (const source of fallback && fallback !== path ? [path, fallback] : [path]) {
        try {
          const loaded = await loader(source);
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

export default NPCAvatars;
