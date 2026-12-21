import Debug from '../DeadwoodReblooms/Debug';
import { skyColors } from './SolarEclipseLayer';

type Kind = 'eclipse' | 'meteor' | 'rainbow' | 'aurora';

export default class Banner {
  public static open(): void {
    let preview: Banner;
    const panel = Debug.preview('deadwood-reblooms-banner-preview', '57rem', () => preview?.stop());
    if (!panel) return;
    const tabs = panel.find('[data-kind]');
    const frame = panel.find('[data-frame]');
    tabs.on('click', ({ currentTarget: button }) => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      tabs.attr('aria-pressed', 'false').removeClass('bg-color-debug-selected');
      $(button).attr('aria-pressed', 'true').addClass('bg-color-debug-selected');
      preview?.stop();
      preview = new Banner(button.dataset.kind as Kind);
      frame.empty().append(preview.sky.skybox);
      void preview.draw();
    });
    tabs.first().trigger('click');
  }

  private readonly sky = new Weather.Renderer.Sky({ id: 'deadwood-reblooms-banner', setup: setup.SkySettings.canvas.banner, layers: [] });
  private readonly background = new Weather.Renderer.Layer('sky', null);
  private readonly lights = new Weather.Renderer.Layer('lights', null, 1, { updateRate: 50 });
  private readonly town = new Weather.Renderer.Layer('town', null, 2, { updateRate: 100 });

  private constructor(kind: Kind) {
    const { sky, background, lights, town } = this;
    sky.mainLayer.canvas.addClass('mw-100');
    sky.initSun();
    sky.initMoon();
    const { sun, moon } = sky.orbitals;
    const night = kind === 'aurora' || kind === 'meteor';
    const date = Time.date.midnight.addHours(night ? 1 : kind === 'rainbow' ? 16 : 13);
    sun.setPosition(date);
    moon.setPosition(date);
    const effects = Weather.Renderer.Effects.effects;
    const parents = Array.from(effects.values(), (effect: any) => [effect, effect.parentLayer]);
    try {
      this.compose(kind, date);
    } finally {
      for (const [effect, parent] of parents) {
        if (effect.parentLayer !== parent) effect.parentLayer = parent;
      }
    }
    sky.layers.set(background.name, background);
    if (night) sky.layers.set(lights.name, lights);
    sky.layers.set(town.name, town);
  }

  private compose(kind: Kind, date: DateTime): void {
    const { background, lights, town } = this;
    const { sun, moon } = this.sky.orbitals;
    const layers = Weather.Renderer.Layers.layers;
    const night = kind === 'aurora' || kind === 'meteor';
    if (night) {
      const color = layers.get('sky').effects[0].color;
      background.addEffect('skyGradiant', { radius: 256, color, position: moon.position, factor: moon.factor });
      background.addEffect('skyStarField', { ...layers.get('bannerStarField').effects[0].params, alpha: 0.85, rotation: date.fractionOfDay * 360, moonPosition: moon.position, moonDiameter: 12 });
      background.addEffect('moonWithPhases', { ...layers.get('moon').effects[0].params, position: moon.position, dayFactor: sun.factor, moonPhaseFraction: date.moonPhaseFraction });
      if (kind === 'aurora') lights.addEffect('aurora');
      else lights.addEffect('meteorShower', { rate: 9, strength: 1, visibility: 1 });
    } else {
      const eclipse = kind === 'eclipse';
      const orbit = { position: sun.position, factor: sun.factor };
      background.addEffect('skyGradiant', { radius: 384, color: skyColors(eclipse ? 1 : 0), ...orbit });
      background.addEffect('skyOrbital', { position: sun.position, ...(eclipse && { images: { orbital: 'img/misc/sky/solar-eclipse-3.png' } }) });
      background.addEffect('outerRadialGlow', { ...layers.get('bannerSunGlow').effects[eclipse ? 1 : 0].params, ...orbit });
      if (!eclipse) background.addEffect('rainbow', { ...layers.get('rainbow').effects[0].params, arcDegrees: 180 });
    }
    const banner = setup.LocationImages.banner as Record<'base' | 'emissive', Record<string, { condition(): boolean }>>;
    const key = Object.keys(banner.base).find(key => banner.base[key].condition())!;
    const location = {
      ...banner,
      base: { [key]: banner.base[key] },
      emissive: { [key]: { ...banner.emissive[key], condition: () => night } }
    };
    for (const { effectName, params } of layers.get('location').effects) {
      if (params.key === 'base' || effectName === 'locationReflective' || (params.key === 'emissive' && night)) town.addEffect(effectName, { ...params }, { location: () => location });
    }
  }

  private async draw(): Promise<void> {
    await Promise.all([...this.sky.layers.values()].flatMap(layer => layer.loadPromises));
    if (!this.sky.skybox[0].isConnected) return;
    await this.sky.initEffects();
    if (!this.sky.skybox[0].isConnected) this.stop();
    else await this.sky.drawLayers();
  }

  private stop(): void {
    this.lights.effects[0]?.onDisable?.();
    this.sky.stopAll();
  }
}
