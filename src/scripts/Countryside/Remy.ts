export default function Remy(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'BeforeLinkZone',
    { widget: 'deadwood-reblooms-remy-school-link', passage: 'Riding School' },
    { widget: 'deadwood-reblooms-remy-captivity', passage: 'Livestock Cell Remy' },
    { widget: 'deadwood-reblooms-remy-estate-link', passage: 'Estate Approach' },
    { widget: 'deadwood-reblooms-remy-birth-reflection', passage: 'Pregnancy Birth Hospital 4' },
    { widget: 'deadwood-reblooms-remy-paternity-link', passage: 'Hospital Paternity Test' }
  );
  maplebirch.tool.patch.traits.add({
    title: 'NPC Traits',
    name: () => maplebirch.t('deadwood-reblooms:remy:trait:stockholm:name'),
    colour: 'white',
    has: () => Boolean(maplebirch.get('Countryside')?.remy.state.syndrome),
    text: () => `<span class='red'>${maplebirch.t('deadwood-reblooms:remy:trait:stockholm:text')}</span>`
  });

  maplebirch.tool.inject({
    widgetPassage: {
      'Widgets Named Npcs': [
        {
          srcmatchgroup: /(<<case Remy>>)(\s*(?:Remy|雷米|<<NPC_CN_NAME _npc>>)\s*<<if \$livestock.intro isnot undefined>>[\s\S]*?)(?=<<case Wren>>)/g,
          to: "$1<<if maplebirch.get('Countryside')?.remy.hasBond>><<= maplebirch.auto('Remy')>><<Remyrelationshiptext>><<else>>$2<</if>>\n\t\t",
          expected: 1
        }
      ]
    }
  });
}
