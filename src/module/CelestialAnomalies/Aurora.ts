import type CelestialAnomalies from '../CelestialAnomalies';

export default class Aurora {
  public constructor(private readonly sky: typeof CelestialAnomalies) {}

  public get next() {
    if (!V.options?.maplebirch?.CelestialAnomalies?.Aurora) return;
    const now = Time.date.timeStamp;
    return V.CelestialAnomalies?.stored.aurora.find(event => event.end > now);
  }

  public get active(): boolean {
    const event = this.next;
    if (!event || event.start > Time.date.timeStamp || Weather.sidebar.sidebarSkyDisabled || Weather.bloodMoon || Weather.meteorShower) return false;
    const weather = Weather.name;
    return (weather === 'clear' || weather === 'lightClouds') && !Weather.isOvercast && Weather.FogGeneration.getFog() < 0.6;
  }

  public refresh(rebuild = false): void {
    const stored = V.CelestialAnomalies?.stored;
    if (!stored || (!rebuild && stored.aurora[0]?.end > Time.date.timeStamp)) return;
    // 凌晨四点前从前一晚开始，保留跨午夜的极光。
    const evening = Time.date.midnight.addHours(Time.hour < 4 ? -3 : 21);
    stored.aurora = this.sky.forecast(evening, date => {
      if (Time.getSeason(date) !== 'winter' || !this.sky.night(date)?.aurora) return;
      return { start: date.timeStamp, end: date.timeStamp + 7 * 3600 };
    });
  }

  public init(): void {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    maplebirch.once(':modifyWeather', () => {
      Weather.Renderer.Effects.add({
        name: 'aurora',
        defaultParameters: {},
        init(this: any): void {
          const glow = this.canvas.ctx.createLinearGradient(0, 0, 0, 1);
          glow.addColorStop(0, '#8849ff00');
          glow.addColorStop(0.26, '#9b5bff69');
          glow.addColorStop(0.55, '#38cdcc80');
          glow.addColorStop(0.78, '#26e794c4');
          glow.addColorStop(0.86, '#83ffbcff');
          glow.addColorStop(0.94, '#14d99652');
          glow.addColorStop(1, '#14d99600');
          this.glow = glow;
        },
        draw(this: any): void {
          const ctx: CanvasRenderingContext2D = this.canvas.ctx;
          const time = motion.matches ? 0 : this.parentLayer.animationGroup.lastUpdateTime / 4500;
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = this.glow;
          for (let x = 0; x < this.canvas.element.width; x++) {
            const far = 20 + 0.24 * x + 4.1 * Math.cos((x + 2) * 0.22 + time);
            const near = 32 - 0.28 * x + 3.5 * Math.sin((x - 1) * 0.198 - time) + 1.4 * Math.cos(x * 0.36 + time);
            const height = 23 + 3 * Math.sin(x * 0.52 + time) + 2 * Math.sin(x * 4.7);
            const light = 0.74 + 0.17 * Math.sin(x * 0.29 - time) + 0.09 * Math.cos(x * 3.4 + time);
            ctx.globalAlpha = 0.42 * light;
            ctx.setTransform(1, 0, 0, height, x, far - 0.86 * height);
            ctx.fillRect(0, 0, 1, 1);
            ctx.globalAlpha = 0.85 * light;
            ctx.setTransform(1, 0, 0, height, x, near - 0.86 * height);
            ctx.fillRect(0, 0, 1, 1);
          }
        }
      });
    });
    maplebirch.dynamic.Weather.addLayer('lightningFar', { effects: [{ effect: 'aurora', drawCondition: () => Weather.aurora }] }, 'concat');
  }
}
