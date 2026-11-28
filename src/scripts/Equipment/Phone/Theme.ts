const key = 'DeadwoodReblooms:phoneTheme';
const formats = ['image/png', 'image/jpeg', 'image/webp'];
const wallpaper = '--deadwood-reblooms-phone-wallpaper';

export default class PhoneTheme {
  private pending?: Promise<void>;
  private revision = 0;

  public constructor(private readonly core: typeof maplebirch) {}

  public async load(screen: HTMLElement): Promise<void> {
    try {
      await this.pending;
      const revision = this.revision;
      const saved = await this.core.services.indexedDB.with('settings', 'readonly', tx => tx.objectStore('settings').get(key));
      const image = saved?.value instanceof Blob ? await this.image(saved.value) : undefined;
      if (screen.isConnected && revision === this.revision) this.show(screen, image);
    } catch {
      this.message(screen, lanSwitch('Could not load your wallpaper.', '壁纸加载失败。'));
    }
  }

  public set(screen: HTMLElement, file: File | null): void {
    if (this.pending) return;
    this.pending = this.save(screen, file).finally(() => {
      this.pending = undefined;
      this.controls(screen);
    });
    this.controls(screen);
  }

  public controls(screen: HTMLElement): void {
    const input = screen.querySelector<HTMLInputElement>('input[data-phone-wallpaper]');
    const clear = screen.querySelector<HTMLButtonElement>('[data-phone-clear]');
    if (input) input.disabled = !!this.pending;
    if (clear) {
      clear.disabled = !!this.pending;
      clear.hidden = !screen.style.getPropertyValue(wallpaper);
    }
  }

  private show(screen: HTMLElement, image?: string): void {
    if (image) screen.style.setProperty(wallpaper, `url("${image}")`);
    else screen.style.removeProperty(wallpaper);
    screen.toggleAttribute('data-wallpaper', !!image);
    this.controls(screen);
  }

  private async save(screen: HTMLElement, file: File | null): Promise<void> {
    const image = file ? await this.image(file) : undefined;
    if (file && !image) {
      this.message(screen, lanSwitch('Choose a PNG, JPG or WebP image under 8 MB.', '请选择 8 MB 以内的 PNG、JPG 或 WebP 图片。'));
      return;
    }
    try {
      await this.core.services.indexedDB.with('settings', 'readwrite', tx => {
        const store = tx.objectStore('settings');
        return file ? store.put({ key, value: file }) : store.delete(key);
      });
      this.revision++;
      if (!screen.isConnected) return;
      this.show(screen, image);
      this.message(screen, file ? lanSwitch('Wallpaper set.', '已设置壁纸。') : lanSwitch('Wallpaper cleared.', '已清除壁纸。'));
    } catch {
      this.message(screen, lanSwitch('Could not save your wallpaper.', '壁纸保存失败。'));
    }
  }

  private async image(file: Blob): Promise<string | undefined> {
    if (!formats.includes(file.type) || !file.size || file.size > 8 * 1024 * 1024) return;
    try {
      // Thalia 的图片策略允许 data:，与原版嵌入图片共用同一入口。
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const image = new Image();
      image.src = url;
      await image.decode();
      if (image.naturalWidth > 0 && image.naturalHeight > 0) return url;
    } catch {
      return;
    }
  }

  private message(screen: HTMLElement, message: string): void {
    const output = screen.querySelector('[data-phone-feedback]');
    if (output) output.textContent = message;
  }
}
