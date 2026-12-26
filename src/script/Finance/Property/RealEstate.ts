import Locations from './Locations';

export default function RealEstate(maplebirch: typeof window.maplebirch): void {
  Locations(maplebirch);
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-company-suite-link'], passage: 'Office Lobby' });
  maplebirch.tool.macro.before('farm_cottage_options', function () {
    new maplebirch.SugarCube.Wikifier(this.output, "<<deadwood-reblooms-rural-invite 'Alex'>><<deadwood-reblooms-rural-entry>>");
  });
  const realEstate = maplebirch.get('Finance')!.realEstate;
  // 原版用 $passage 作菜谱标题和烹饪后的返回地址。这里只改标题。
  maplebirch.tool.macro.after(
    'kitchenDisplay',
    function () {
      if (V.passage === 'Deadwood Reblooms Property Kitchen') $(this.output).find('.kitchenJournal > summary .numbered-label-text').text(lanSwitch('Kitchen', '厨房'));
    },
    ':storyinit'
  );
  const mirrors = maplebirch.get('Breakthroughs')?.mirrors;
  for (const property of realEstate.properties) {
    const { id, name, mirror_label } = property;
    mirrors?.register('property_' + id, {
      name: [name.EN, name.CN],
      link: [mirror_label.EN, mirror_label.CN],
      exit: 'Deadwood Reblooms Property Mirror ' + id,
      available: () => realEstate.canVisit(id)
    });
    if (property.location) continue;
    maplebirch.tool.patch.location.configure(
      `deadwood_reblooms_home_${property.id}`,
      {
        folder: `property-${property.id}`,
        base: {
          default: { condition: () => !Weather.isSnow && !Weather.lightsOn, image: 'base.png' },
          snow: { condition: () => Weather.isSnow && !Weather.lightsOn, image: 'snow.png' },
          night: { condition: () => !Weather.isSnow && Weather.lightsOn, image: 'base-night.png' },
          snowNight: { condition: () => Weather.isSnow && Weather.lightsOn, image: 'snow-night.png' }
        },
        emissive: { image: 'emissive.png', condition: () => Weather.lightsOn, color: '#fbff86dd', size: 4, intensity: 0.8 },
        weather: {
          fogDistributionCurve: 1,
          rainSplashEnabled: property.id !== 'penthouse',
          fogEnabled: property.id !== 'penthouse',
          groundBounds: { splashes: { top: 4, bottom: 0 }, fog: { top: 19, bottom: 0 } }
        }
      },
      { overwrite: true }
    );
  }
  maplebirch.tool.patch.location.configure('deadwood_reblooms_home', {
    // current 沿用产权、出租和冻结判断，并在切换存档后读取当前房屋。
    customMapping: () => {
      const property = V.Finance?.real_estate ? realEstate.current : undefined;
      return property ? (property.location ?? `deadwood_reblooms_home_${property.id}`) : 'home';
    }
  });

  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-property-furnishings-link'], passage: 'Furniture Shop' });
  // 这些原版 Passage 能与 NPC 当面交谈。课堂入口还需由原版出勤状态与考试阶段筛选。
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: "deadwood-reblooms-property-invitation-link 'Whitney'", passage: 'Maths Lesson' },
    { widget: "deadwood-reblooms-property-invitation-link 'Kylar'", passage: ['English Lesson', 'English Classroom'] },
    { widget: "deadwood-reblooms-property-invitation-link 'Sydney'", passage: ['Science Lesson', 'English Classroom'] },
    { widget: "deadwood-reblooms-property-invitation-link 'Robin'", passage: ['History Lesson', 'History Classroom'] },
    { widget: "deadwood-reblooms-property-invitation-link 'Avery'", passage: 'Avery Date Order' }
  );
  maplebirch.tool.inject({
    // 原版的普通地点列表都在各街道事件分支内。把入口放在该列表的首个固定图标前，
    // 自然继承过桥、遭遇战和其他特殊事件的排除条件。五个锚点在英中原版各出现一次。
    locationPassage: {
      'Manor Kylar Room': [
        { src: '<<effects>>', applyafter: '<<set _kylar_away to ["deadwood_reblooms_home", "deadwood_reblooms_outing"].includes(maplebirch.npc.Schedule.get("Kylar").location)>>', expected: 1 },
        // 床铺和父母的留宿剧情照常开放，只有本人在场才能叫醒或请教。
        { srcmatch: /Time\.hour (?:gte 18|lte 6)/g, to: '(!_kylar_away and $&)', expected: 6 }
      ],
      Farmland: [{ src: '<<farmicon "meadow">>', applybefore: '<<deadwood-reblooms-property-street>>', expected: 1 }],
      'Farm Cottage': [
        {
          src: '<<elseif Time.hour gte 21 or Time.hour lte 4>>',
          applybefore:
            '<<elseif maplebirch.get("Finance").realEstate.rural.present("Alex")>><<lanSwitch "Alex’s boots are gone. The cottage is quiet." "艾利克斯的靴子不在门边，楼上也静悄悄的。">><br><br>',
          expected: 1
        }
      ],
      'Farm Alex Bedroom': [
        {
          src: '<<elseif Time.dayState is "night" and !$alex.night.inPcBed and !$alex.night.gotUp>>',
          applybefore:
            '<<elseif maplebirch.get("Finance").realEstate.rural.present("Alex")>><<lanSwitch "The bed is empty. Alex is down by the sluice tonight." "床上空着。艾利克斯今晚住在水闸那边。">><br><br><<main_hall_icon>><<lanLink ["Go downstairs (0:01)", "下楼 (0:01)"] "Farm Cottage">><<pass 1>><</lanLink>><<exit>>',
          expected: 1
        }
      ],
      'Cabin Eden Actions': [{ src: '<<edenFluidsCheck>>', applyafter: "<<deadwood-reblooms-rural-invite 'Eden'>>", expected: 1 }],
      'Bird Tower Perch': [{ srcmatch: /<<bird_perch_options>>(?=\s*<<else>>)/, applybefore: "<<deadwood-reblooms-rural-invite 'Great Hawk'>>", expected: 1 }],
      'Wolf Relax': [{ src: '<<if canGiftFood("Black Wolf")>>', applybefore: "<<deadwood-reblooms-rural-invite 'Black Wolf'>>", expected: 1 }],
      'Ocean Breeze': [{ src: '<<if Time.openingHours() and $exposed lt 1 and $daily.cafeEaten', applybefore: '<<deadwood-reblooms-cafe-seated>>\n', expected: 1 }],
      "Robin's Room Entrance": [
        {
          src: '<<elseif _robin_location is "sleep">>',
          applybefore:
            '<<elseif ["deadwood_reblooms_home", "deadwood_reblooms_outing"].includes(_robin_location)>>\n' +
            '\t<<if _robin_location is "deadwood_reblooms_home">><<lanSwitch "There’s a note on the door. “I’ll be at our place.”" "门上贴着罗宾的便条。“我回咱们家了。”">>' +
            '<<else>><<lanSwitch "You knock on Robin’s door. No answer." "你敲了敲罗宾的房门。没人应声。">><</if>><br><br>\n' +
            '\t<<main_hall_icon>><<lanLink ["Main hall (0:01)", "大厅 (0:01)"] "Orphanage">><<pass 1>><</lanLink>><br>\n',
          expected: 1
        }
      ],
      'Whitney Home Knock': [
        {
          src: '<<elseif Time.dayState is "dawn">>',
          applybefore:
            '<<elseif maplebirch.get("Finance").realEstate.residents.location("Whitney", "flats") isnot "flats">><<set _whitney_away to true>>\n' +
            '\t<<lanSwitch "You knock again. Still no answer." "你又敲了两下。里面还是没动静。">><br><br>\n' +
            '\t<<getouticon>><<lanLink ["Leave (0:02)", "离开 (0:02)"] "Barb Street">><<pass 2>><</lanLink>><br>\n',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Gwylan Widgets': [{ src: '<<gwylanOptionsService>>', applybefore: "<<deadwood-reblooms-rural-invite 'Gwylan'>>", expected: 1 }],
      'Widgets Kylar': [{ src: '<<if _lewdIdea>>', applybefore: '<<deadwood-reblooms-property-invitation-menu>>\n\t\t', expected: 1 }],
      'Widgets Whitney': [{ src: '<<if !_noOptions>>', applyafter: '\n\t\t\t<<deadwood-reblooms-property-invitation-menu>>', expected: 1 }],
      'Widgets Mason': [
        {
          srcmatch: /<<socialiseicon>>(?=<<link \[\[[^|\]\r\n]+\|Mason Pond Chat\]\]>>)/,
          applybefore: "<<deadwood-reblooms-property-invitation-link 'Mason' 'Mason Pond'>>\n\t\t",
          expected: 1
        }
      ],
      'Wren Widgets': [
        {
          srcmatch: /<<link \[\[[^|\]\r\n]+\|Smuggler Pub Wren Chat\]\]>>/,
          applybefore: "<<deadwood-reblooms-property-invitation-link 'Wren' 'Smuggler Pub Wren'>>\n\t",
          expected: 1
        }
      ],
      'Widgets Wardrobe': [
        {
          src: '<<case "Farm Wardrobe">>',
          applybefore: '<<case "Deadwood Reblooms Property Wardrobe" "Deadwood Reblooms Company Suite Storage">>\n\t\t\t<<deadwood-reblooms-property-wardrobe-exit>>\n\t\t',
          expected: 1
        }
      ]
    }
  });
}
