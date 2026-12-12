export default function ColdmoonHarbour(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.patch.location.configure(
    'deadwood_coldmoon_harbour',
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
  maplebirch.tool.onInit(() => {
    setup.addlocation('deadwood_ghost_ship').parent('sea').location().inside().build();
    maplebirch.tool.patch.location.configure(
      'deadwood_ghost_ship',
      {
        folder: 'ghost-ship',
        customMapping: () => 'deadwood_ghost_ship',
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
    maplebirch.tool.patch.location.configure('seadocks', {
      customMapping: () => {
        if (maplebirch.passage.title.startsWith('Deadwood Reblooms Coldmoon Harbour')) return 'deadwood_coldmoon_harbour';
        return typeof originalMapping === 'function' ? originalMapping.call(setup.Locations) : originalImage;
      }
    });
    maplebirch.tool.patch.location.apply();
  });

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Pirates': [
        {
          srcmatch: /<<widget "events_pirate_deck">>\s*<<cleareventpool>>/,
          applyafter: '\n\t<<deadwood-reblooms-pirate-raid-pool>>',
          expected: 1
        }
      ]
    },
    locationPassage: {
      'Mer Street': [{ src: '<<merpiericon>>', applybefore: '<<deadwood-reblooms-harbour-link>>\n\t\t', expected: 1 }],
      'Mer Pier': [{ src: '<<if canStartFishing()>>', applybefore: '<<deadwood-reblooms-harbour-crew-tag>>\n', expected: 1 }],
      Museum: [{ src: '<<museumtalk>>', applyafter: '\n\t<<deadwood-reblooms-harbour-museum-tag>>', expected: 1 }],
      'Pirate Zephyr': [{ src: '<<getouticon>>', applybefore: '<<deadwood-reblooms-harbour-zephyr-link>>\n', expected: 1 }],
      'Smuggler Pub Zephyr': [{ srcmatch: /<<link \[\[[^\]]+\|Smuggler Pub\]\]>>/, applybefore: '<<deadwood-reblooms-harbour-zephyr-link>>\n', expected: 1 }],
      'Pirate Return 2': [{ src: '$spear_vessel is "zephyr"', to: '$spear_vessel is "Zephyr"', expected: 1 }]
    }
  });
  // 实际离船时收束囚禁，保留当前页面的剧情与出口。
  maplebirch.dynamic.regStateEvent('gate', 'deadwood-reblooms-ghostship-interrupted', {
    cond: () => V.MoreTransformations?.harbour?.captivity?.active && !maplebirch.passage.title.startsWith('Deadwood Reblooms Ghost Ship '),
    action: () => {
      maplebirch.SugarCube.Wikifier.wikifyEval('<<deadwood-reblooms-ghostship-release "interrupted">>');
    }
  });
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-pirate-raid-link', passage: 'Pirate Deck' });

  const ready = (hand: 'left' | 'right') => {
    const target = V.NPCList?.[Number(V[`${hand}target`])];
    return (
      !!maplebirch.get('MoreTransformations') &&
      ((target?.per === 'deadwood_harbour_ghost' && V.MoreTransformations?.harbour?.fighting && Time.isBloodMoon()) ||
        (target?.per === 'deadwood_ship_undead' && V.MoreTransformations?.harbour?.raid?.stage === 'fight' && V.location === 'pirate_ship' && Weather.dayState === 'night') ||
        (target?.per === 'deadwood_coin_guard' && V.MoreTransformations?.treasure?.guardian === 'fight' && V.location === 'island')) &&
      !V.possessed &&
      !V.nextPassage &&
      !V.nextPassageCheck &&
      V.combat === 1 &&
      V.enemytype === 'man' &&
      V.enemyhealth > 0 &&
      V.consensual === 0 &&
      V[`${hand}arm`] === 0 &&
      V.position !== 'stalk' &&
      !(V.orgasmdown > 0) &&
      V.dissociation < 2 &&
      !(V.trance > 0 || V.panicparalysis > 0 || V.panicviolence > 0 || (V.pain >= 100 && V.willpowerpain === 0)) &&
      target?.active === 'active' &&
      target.stance !== 'defeated' &&
      (V.enemyno < 2 || target.health > 0)
    );
  };
  for (const hand of ['left', 'right'] as const) {
    maplebirch.combat.CombatAction.reg(
      {
        id: `coldmoon-banish-${hand}`,
        actionType: hand === 'left' ? 'leftaction' : 'rightaction',
        cond: () => ready(hand) && V.angel >= 4 && V.angelBanish > 0 && !V.banishDisable,
        display: () => lanSwitch(`Banish the dead (${V.angelBanish}/${V.angelBanishMax})`, `放逐亡灵 (${V.angelBanish}/${V.angelBanishMax})`),
        value: () => 'deadwoodHarbourBanish',
        color: 'def',
        order: 1,
        effect: `<<deadwood-reblooms-harbour-attack '${hand}' 'banish'>>`
      },
      {
        id: `coldmoon-weapon-${hand}`,
        actionType: hand === 'left' ? 'leftaction' : 'rightaction',
        cond: () => ready(hand) && !!maplebirch.get('Equipment')?.templeWeapons.weapon,
        display: () => (V.temple_weapon === 'whip' ? lanSwitch('Strike with whip', '挥鞭') : lanSwitch('Strike with baton', '挥棍')),
        value: () => 'deadwoodHarbourWeapon',
        color: 'def',
        order: 1,
        effect: `<<deadwood-reblooms-harbour-attack '${hand}' 'weapon'>>`
      }
    );
  }
}
