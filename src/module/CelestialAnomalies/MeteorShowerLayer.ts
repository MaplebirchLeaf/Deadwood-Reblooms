function meteorEffect(rate: number, motion: MediaQueryList) {
  return {
    effect: 'meteorShower',
    drawCondition(this: any): boolean {
      return !motion.matches && Weather.meteorShower && this.renderInstance.orbitals.sun.factor < 0.2 && !this.renderInstance.sidebarSkyDisabled;
    },
    params: { rate },
    bindings: {
      strength(): number {
        return maplebirch.get('CelestialAnomalies')!.meteor.strength;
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
        this.onDisable();
        if (this.drawCondition()) this.onEnable();
      },

      onEnable(this: any): void {
        if (this.emitter) return;

        // 粒子帧数随设备变化，绘制时不推进核心随机序列。
        const { rand } = maplebirch.tool;
        const { seed } = maplebirch.get('DeadwoodReblooms')!;
        const random = rand.create({ seed: rand.seedOf(`${seed}:meteor:particles:${this.rate}`) });
        const { width, height } = this.canvas.element;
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
            const speed = (42 + random.unit() * 26) * scale;
            const angle = 0.42 + random.unit() * 0.12;
            return {
              position: { x: random.unit() * width * 0.82 - 7 * scale, y: random.unit() * height * 0.42 },
              velocity: {
                x: Math.cos(angle) * speed,
                y: Math.sin(angle) * speed
              },
              size: {
                w: (6 + random.unit() * 6) * scale,
                h: random.unit() < 0.2 ? Math.min(2, scale) : 1
              },
              color: random.unit() < 0.25 ? '#b9d8ff' : '#f4f1df',
              fadeStart: 0.16 + random.unit() * 0.18
            };
          }
        });
      },

      onDisable(this: any): void {
        this.emitter?.destroy();
        this.emitter = null;
      },

      draw(this: any): void {
        if (this.emitter) this.emitter.spawnRate = this.rate * this.strength * this.visibility;
        this.emitter?.draw();
      }
    });
  });

  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const weather = maplebirch.dynamic.Weather;
  weather.addLayer('lightningFar', { effects: [meteorEffect(3.5, motion)] }, 'concat');
  weather.addLayer('bannerOvercastClouds', { effects: [meteorEffect(9, motion)] }, 'concat');
}
