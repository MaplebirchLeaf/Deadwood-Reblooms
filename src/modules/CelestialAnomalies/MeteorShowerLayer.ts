import Random from '../DeadwoodReblooms/Random';

function meteorEffect(rate: number, motion: MediaQueryList) {
  return {
    effect: 'meteorShower',
    drawCondition(this: any): boolean {
      return !motion.matches && Weather.meteorShower && this.renderInstance.orbitals.sun.factor < 0.2 && !this.renderInstance.sidebarSkyDisabled;
    },
    params: { rate },
    bindings: {
      strength(): number {
        return maplebirch.get('CelestialAnomalies')!.MeteorShowerStrength;
      },
      visibility(): number {
        return Math.clamp(1 - Weather.overcast * 0.4 - Math.max(0, Weather.precipitationIntensity - 1) * 0.1, 0.35, 1);
      }
    }
  };
}

export default function applyMeteorShowerLayer(): void {
  maplebirch.once(':modifyWeather', () => {
    Weather.Renderer.Effects.add({
      name: 'meteorShower',
      defaultParameters: {
        rate: 3,
        strength: 0,
        visibility: 1
      },

      init(this: any): void {
        this.emitter?.destroy();
        this.emitter = null;

        this.stop = (): void => {
          this.emitter?.destroy();
          this.emitter = null;
          this.parentLayer.animationGroup.stop();
        };

        this.start = (): void => {
          if (this.emitter || !this.drawCondition()) return;

          const width = this.canvas.element.width;
          const height = this.canvas.element.height;
          const scale = Math.clamp(Math.sqrt(width / 32), 1, 5);
          this.emitter = new Weather.Renderer.ParticleEmitter(this.canvas.ctx, {
            origin: { x: 0, y: 0 },
            maxParticles: Math.ceil(this.rate * 2),
            spawnRate: this.rate * this.strength * this.visibility,
            animationGroup: this.parentLayer.animationGroup,
            initialSettings: {
              shape: 'line',
              color: '#e7edff',
              alpha: 1,
              lifetime: 1,
              fade: true,
              fadeStart: 0.24,
              fadeTime: 0.5,
              shrinkDuration: 0.25
            },
            generator: () => {
              const speed = (42 + Random.current.visual() * 26) * scale;
              const angle = 0.42 + Random.current.visual() * 0.12;
              return {
                position: { x: Random.current.visual() * width * 0.82 - 7 * scale, y: Random.current.visual() * height * 0.42 },
                velocity: {
                  x: Math.cos(angle) * speed,
                  y: Math.sin(angle) * speed
                },
                size: {
                  w: (6 + Random.current.visual() * 6) * scale,
                  h: Random.current.visual() < 0.2 ? Math.min(2, scale) : 1
                },
                color: Random.current.visual() < 0.25 ? '#b9d8ff' : '#f4f1df',
                fadeStart: 0.16 + Random.current.visual() * 0.18
              };
            }
          });
        };

        this.start();
      },

      onEnable(this: any): void {
        this.start();
        this.parentLayer.animationGroup.start();
      },

      onDisable(this: any): void {
        this.stop();
      },

      draw(this: any): void {
        if (this.emitter) this.emitter.spawnRate = this.rate * this.strength * this.visibility;
        this.emitter?.draw();
      }
    });

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    for (const [name, rate] of [
      ['deadwood-reblooms-meteors', 3.5],
      ['deadwood-reblooms-banner-meteors', 9]
    ] as const) {
      const { effect, params, bindings, drawCondition } = meteorEffect(rate, motion);
      const layer = new Weather.Renderer.Layer(name, undefined, 1.1, { updateRate: 50 });
      layer.addEffect(effect, params, bindings, drawCondition, 'source-over');
      const group = layer.animationGroup;
      const start = group.start.bind(group);
      const reset = group.reset.bind(group);
      // 原版天气更新会重新检查效果。流星出现后才启动动画，重建天空时释放发射器。
      group.start = () => {
        if (layer.effects[0]?.emitter && group.animationFrameId === null) start();
      };
      group.reset = () => {
        layer.effects[0]?.stop?.();
        reset();
      };
      Weather.Renderer.Layers.layers.set(name, layer);
    }
  });
}
