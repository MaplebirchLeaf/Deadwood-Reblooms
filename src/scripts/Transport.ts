import Catalog from '../modules/Transport/Catalog';

export default function Transport(maplebirch: typeof window.maplebirch): void {
  if (maplebirch.get('Equipment')) {
    maplebirch.tool.wrap('deadwood-reblooms-carry-refresh', next => {
      const result = next();
      if (document.getElementById('deadwood-reblooms-sea-fishing-link')) maplebirch.SugarCube.Wikifier.wikifyEval("<<run Dynamic.render('deadwood-reblooms-sea-fishing-link')>>");
      return result;
    });
  }
  maplebirch.tool.addTo('BeforeLinkZone', {
    widget: "dynamic 'deadwood-reblooms-transport-entry' 'deadwood-reblooms-transport-entry'",
    passage: [...Catalog.routes, ...Catalog.roads]
      .filter(route => !route.passage.endsWith(' Street'))
      .map(route => route.passage)
      .concat('Forest', 'Moor')
  });
  maplebirch.tool.inject({
    locationPassage: {
      'Mer Pier': [{ src: '<<mericon>>', applybefore: '<<include "Deadwood Reblooms Passenger Landing">>', expected: 1 }],
      Beach: [{ src: '<<cliff>>', applybefore: '<<include "Deadwood Reblooms Passenger Landing">>', expected: 1 }]
    },
    widgetPassage: {
      Widgets: [
        {
          src: '<<set $map.location to _args[0]>>',
          applybefore: "<<if $passage.endsWith(' Street') and !_args[1]>><<dynamic 'deadwood-reblooms-transport-entry' 'deadwood-reblooms-transport-entry'>><</if>>",
          expected: 1
        }
      ]
    }
  });
  maplebirch.tool.patch.location.configure('deadwood_transport_bicycle', { customMapping: () => 'shopping_centre' });
  maplebirch.tool.onInit(() => {
    for (const ship of ['coastal-ferry', 'cabin-launch', 'ocean-liner', 'private-liner']) {
      const id = 'deadwood_' + ship.replace('-', '_');
      setup.addlocation(id).parent('sea').location().outside().build();
      maplebirch.tool.patch.location.configure(id, {
        folder: 'transport-' + ship,
        customMapping: () => id,
        base: {
          day: { condition: () => !Weather.lightsOn, image: 'base.png' },
          night: { condition: () => Weather.lightsOn, image: 'base-night.png' }
        }
      });
    }
    setup.addlocation('deadwood_liner_interior').parent('deadwood_private_liner').inside().build();
    maplebirch.tool.patch.location.apply();
  });
  const shopOpen = () => Time.hour >= 8 && Time.hour < 18;
  const openingHours = {
    motors: shopOpen,
    service: shopOpen,
    petrol: () => true,
    school: () => Time.weekDay !== 1 && Time.hour >= 9 && Time.hour < 17
  };
  for (const [location, open] of Object.entries(openingHours)) {
    maplebirch.tool.patch.location.configure(
      `deadwood_transport_${location}`,
      {
        folder: `transport-${location}`,
        base: {
          default: { condition: () => open() && !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
          snow: { condition: () => open() && Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
          night: { condition: () => open() && !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
          snowNight: { condition: () => open() && Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' },
          ...(location === 'petrol'
            ? {}
            : {
                closed: { condition: () => !open() && !Weather.isSnow && !Weather.lightsOn, image: 'closed.png' },
                snowClosed: { condition: () => !open() && Weather.isSnow && !Weather.lightsOn, image: 'snow-closed.png' },
                closedNight: { condition: () => !open() && !Weather.isSnow && Weather.lightsOn, image: 'closed-night.png' },
                snowClosedNight: { condition: () => !open() && Weather.isSnow && Weather.lightsOn, image: 'snow-closed-night.png' }
              })
        },
        emissive: { image: 'emissive.png', condition: () => open() && Weather.lightsOn, color: '#f6d49edd', size: 3, intensity: 0.65 },
        weather: {
          fogDistributionCurve: 1,
          rainSplashEnabled: true,
          fogEnabled: true,
          groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } }
        }
      },
      { overwrite: true }
    );
  }
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-transport-places', passage: ['Harvest Street', 'Elk Street', 'Shopping Centre'] });
  maplebirch.tool.addTo('CustomLinkZone', { widget: [1, 'deadwood-reblooms-transport-places 1'], passage: 'Harvest Street' });
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    {
      widget: 'deadwood-reblooms-transport-ride-link',
      match: /^(?:Robin|Whitney Home|Sydney|Temple Sydney|Library Rental Counter|Book Rental|English Play|School Front Courtyard|School Leave Whitney|Kylar Courtyard)| Street$/
    },
    { widget: 'deadwood-reblooms-transport-avery-link', passage: 'Oxford Street' }
  );
  maplebirch.tool.addTo('Header', { widget: 'deadwood-reblooms-transport-header', match: /^Deadwood Reblooms Transport (?:Menu|Travel|Taxi (?:Dispatch|Pickup))$/ });
  maplebirch.tool.addTo('SkillsBox', 'deadwood-reblooms-transport-skill');

  // 路考资格是赛事、悬赏、劫案、出租车与出游的共同前置，单独列出一条特质。
  maplebirch.tool.patch.traits.add({
    title: 'Special Traits',
    name: () => maplebirch.t('deadwood-reblooms:transport:trait:licence:name'),
    colour: 'green',
    has: () => V.Transport?.school?.motor_vehicle?.licensed === true,
    text: () => maplebirch.t('deadwood-reblooms:transport:trait:licence:text')
  });
}
