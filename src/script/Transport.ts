export default function Transport(core: typeof maplebirch): void {
  const { tool } = core;
  const transport = core.get('Transport')!;
  const { routes } = transport;

  const { liner } = transport.sea;
  core.on(':timeChange', () => liner.update());
  core.on(':onWeather', () => liner.update());
  core.dynamic.State.add('gate', 'deadwood-reblooms-transport-return', {
    action: () => {
      liner.update(true);
      const trip = transport.state?.trip;
      if (trip && V.passage !== (trip.kind === 'drive' ? transport.drive.passage : transport.roadside.passage)) transport.state.trip = null;
    }
  });

  core.dynamic.State.add('gate', 'deadwood-reblooms-transport-fishing', {
    cond: () => V.passagePrev === 'Deadwood Reblooms Transport Fishing' && V.passage !== V.passagePrev,
    action: () => {
      window.resetFishingCatchState();
      window.fishingMinigameEnd();
    }
  });

  tool.macro.after(
    'fishingMinigameFrame',
    function () {
      if (V.passage !== 'Deadwood Reblooms Transport Fishing') return;
      const hull = V.location === 'deadwood_private_liner' ? 'liner' : V.location === 'deadwood_fishing_cutter' ? 'cutter' : 'launch';
      $(this.output)
        .find('.fishing-minigame-container > img:first-child')
        .attr('src', 'img/misc/fishing-minigame/' + hull + '.png');
    },
    ':storyinit'
  );

  tool.addTo('Journal', 'deadwood-reblooms-transport-journal');
  // 街道与公园由原版生成出行列表。与公交并列，地图模式仍可取车。
  tool.macro.before('loiter', () => {
    if (routes.point(V.passage) && transport.state.vehicles.length) core.SugarCube.Wikifier.wikifyEval('<<add_link "<<deadwood-reblooms-transport-vehicles true>>">><<hideDisplay>>');
  });
  tool.addTo(
    'BeforeLinkZone',
    {
      widget: 'deadwood-reblooms-rides',
      match: /^(?:Robin|Sydney|Temple Sydney|Whitney Home|School Leave Whitney$|Kylar |Oxford Street$|Library |English Play |Deadwood Reblooms Property Home$)/
    },
    { widget: 'deadwood-reblooms-transport-landing', passage: ['Mer Pier', 'Beach', 'Rocks'] },
    { widget: 'deadwood-reblooms-transport-entry', passage: ['Shopping Centre', 'Harvest Street', 'Elk Street'] },
    { widget: 'deadwood-reblooms-transport-vehicles', passage: routes.passages.filter(name => !name.endsWith(' Street') && name !== 'Park' && name !== 'Farmland') }
  );
  tool.addTo('CustomLinkZone', { widget: [-2, 'deadwood-reblooms-transport-vehicles'], passage: 'Farmland' });

  for (const ship of ['coastal-ferry', ...Object.values(transport.sea.config.boats).map(boat => boat.icon)]) {
    tool.patch.location.configure(`deadwood_${ship.replace('-', '_')}`, {
      folder: `transport-${ship}`,
      base: {
        default: { condition: () => !Weather.lightsOn, image: 'base.png' },
        night: { condition: () => Weather.lightsOn, image: 'base-night.png' }
      }
    });
  }

  for (const place of ['motors', 'school']) {
    tool.patch.location.configure(`deadwood_transport_${place}`, {
      folder: `transport-${place}`,
      base: {
        default: { condition: () => !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
        snow: { condition: () => Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
        night: { condition: () => !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
        snowNight: { condition: () => Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' }
      },
      emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#f6d49edd', size: 3, intensity: 0.65 },
      weather: { fogDistributionCurve: 1, rainSplashEnabled: true, fogEnabled: true, groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } } }
    });
  }
}
