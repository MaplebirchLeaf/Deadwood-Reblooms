export default function Harbour(core: typeof maplebirch): void {
  core.tool.patch.location.configure(
    'deadwood_reblooms_coldmoon_harbour',
    {
      folder: 'coldmoon-harbour',
      base: {
        default: { condition: () => !Time.isBloodMoon() && !Weather.isSnow, image: 'base.png' },
        snow: { condition: () => !Time.isBloodMoon() && Weather.isSnow, image: 'snow.png' },
        bloodMoon: { condition: () => Time.isBloodMoon() && !Weather.isSnow, image: 'blood-moon.png' },
        bloodMoonSnow: { condition: () => Time.isBloodMoon() && Weather.isSnow, image: 'blood-moon-snow.png' }
      },
      emissive: {
        windows: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#e6bc70', size: 2, intensity: 0.4 },
        ship: { image: 'blood-moon-emissive.png', condition: () => Time.isBloodMoon(), color: '#aac7a2', size: 1, intensity: 0.25 }
      },
      reflective: {
        mask: { image: 'reflective.png', verticalFactor: 4, amplitude: 15 },
        overlay: { image: 'water.png', compositeOperation: 'overlay', alpha: 0.3 },
        waves: { image: 'waves.png', alpha: 0.4, alwaysDisplay: false, compositeOperation: 'overlay', animation: { frameDelay: 900, cycleDelay: 0 } }
      },
      weather: {
        fogDistributionCurve: 1,
        rainSplashEnabled: true,
        fogEnabled: true,
        groundBounds: { splashes: { top: 6, bottom: 0 }, fog: { top: 18, bottom: 0 } }
      }
    },
    { overwrite: true }
  );
  core.tool.onInit(() => {
    setup.addlocation('deadwood_reblooms_ghost_ship').parent('sea').location().inside().build();
    core.tool.patch.location.configure(
      'deadwood_reblooms_ghost_ship',
      {
        folder: 'ghost-ship',
        customMapping: () => 'deadwood_reblooms_ghost_ship',
        // 与囚禁剧情共用昼夜判断，地点图显示原版船形的潜航与浮航外观。
        base: {
          submerged: { condition: () => Weather.dayState !== 'night', image: 'base.png' },
          surfaced: { condition: () => Weather.dayState === 'night', image: 'base-night.png' }
        },
        emissive: { image: 'emissive.png', condition: () => Weather.dayState === 'night', color: '#a5b9a2', size: 2, intensity: 0.35, blur: 0.2 },
        weather: {
          rainSplashEnabled: false,
          fogEnabled: true,
          fogDistributionCurve: 1,
          groundBounds: { splashes: { top: 0, bottom: 0 }, fog: { top: 20, bottom: 0 } }
        }
      },
      { overwrite: true }
    );
    const originalMapping = setup.Locations.seadocks;
    const originalImage = Object.hasOwn(setup.LocationImages, 'seadocks') ? 'seadocks' : 'home';
    // 仅替换本组港湾页面的侧栏画面，保留原版地点与其他码头页面的映射。
    core.tool.patch.location.configure('seadocks', {
      customMapping: () => {
        if (core.passage.title.startsWith('Deadwood Reblooms Coldmoon Harbour')) return 'deadwood_reblooms_coldmoon_harbour';
        return typeof originalMapping === 'function' ? originalMapping.call(setup.Locations) : originalImage;
      }
    });
    core.tool.patch.location.apply();
  });

  core.tool.inject({
    widgetPassage: {
      'Widgets Pirates': [
        {
          src: '<<addinlineevent "pirate_scum_deck_1"',
          applybefore: '<<deadwood-reblooms-pirate-raid-pool>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Mer Street': [{ src: '<<merpiericon>>', applybefore: '<<deadwood-reblooms-harbour-link>>\n\t\t', expected: 1 }]
    }
  });
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-harbour-crew-tag', passage: 'Mer Pier' });
  // 实际离船时收束囚禁，保留当前页面的剧情与出口。
  core.dynamic.State.add('gate', 'deadwood-reblooms-ghostship-interrupted', {
    cond: () => V.MoreTransformations?.harbour?.captivity?.active && !core.passage.title.startsWith('Deadwood Reblooms Ghost Ship '),
    action: () => {
      core.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-ghostship-release "interrupted">>');
    }
  });
  core.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-harbour-zephyr-link'], passage: ['Pirate Zephyr', 'Smuggler Pub Zephyr'] });
  core.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-pirate-raid-link', passage: 'Pirate Deck' });

  const { undead } = core.get('MoreTransformations')!;
  for (const hand of ['left', 'right'] as const) {
    core.combat.actions.reg({
      id: `coldmoon-banish-${hand}`,
      actionType: hand === 'left' ? 'leftaction' : 'rightaction',
      cond: () => undead.banish(hand),
      display: () => lanSwitch(`Banish the dead (${V.angelBanish}/${V.angelBanishMax})`, `放逐亡灵 (${V.angelBanish}/${V.angelBanishMax})`),
      value: () => 'deadwoodHarbourBanish',
      color: 'def',
      order: 1,
      effect: `<<deadwood-reblooms-harbour-attack '${hand}'>>`
    });
  }
}
