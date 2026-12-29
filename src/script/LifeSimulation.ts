import traits from './DeadwoodReblooms/Traits';
import Exhibition from './LifeSimulation/School/Exhibition';
import Gym from './LifeSimulation/Gym';
import School from './LifeSimulation/School';
import SchoolNPCs from './LifeSimulation/School/NPCs';
import PoolParty from './LifeSimulation/School/PoolParty';
import PartnerMedicine from './LifeSimulation/PartnerMedicine';

export default function LifeSimulation(maplebirch: typeof window.maplebirch): void {
  const life = maplebirch.get('LifeSimulation')!;
  const { tool } = maplebirch;
  tool.addTo('Options', 'deadwood-reblooms-life-options');
  const trait = traits(maplebirch, 'lifesimulation', 'School Traits');
  tool.patch.traits.add(
    trait('history', 'green', life.school.grades.honours.history),
    trait('attendancePass', 'green', () => V.LifeSimulation.school.attendance_exempt),
    trait('prefect', 'green', () => V.LifeSimulation.school.role === 'prefect'),
    trait('president', 'green', () => V.LifeSimulation.school.role === 'president'),
    trait('symbiosis', 'lewd', () => life.symbiosis.unlocked, 'Special Traits')
  );
  const antique = () => {
    const t = (key: string) => maplebirch.t('deadwood-reblooms:LifeSimulation:history:antique:' + key);
    tool.patch.antiques.add('antiquegoldpriestess', {
      name: 'Golden Priestess Statuette',
      cn_name: '镀金女祭司像',
      icon: 'antiques/antique-golden-priestess.png',
      hint: t('hint'),
      museum: t('museum'),
      journal: t('journal'),
      journalName: t('journalName')
    });
  };
  antique();
  maplebirch.on(':language', antique);
  tool.inject({
    locationPassage: {
      "Bailey's Office Robin 2": [{ src: '<<set $bailey.rent.amount *= 2>>', to: '<<set $bailey.rent.amount += $bailey.rent.amount - $LifeSimulation.bailey_rent_debt>>', expected: 1 }],
      "Head's Office": [{ srcmatch: /<br>(?=\s*<<getouticon>>[^\n]*\$daily\.leighton\.pcWastedTime to true>>)/, applybefore: '<<deadwood-reblooms-school-office-options>>', expected: 1 }]
    },
    widgetPassage: {
      'Widgets Mirror': [{ src: '<<if Object.keys(_bodyPartOptions).length gt 0>>', applyafter: '<<deadwood-reblooms-bodywriting>>', expected: 1 }],
      'Widgets Combat Man-Combat': ['<<arousal -1000>><<llarousal>>', '<<pain -8>><<llpain>>'].map(prefix => ({
        src: prefix + '<<defiance 5 _n>>',
        to: prefix + '<<defiance 5 _n "passive">>',
        expected: 1
      }))
    }
  });
  Exhibition(maplebirch);
  Gym(maplebirch);
  School(maplebirch);
  SchoolNPCs(maplebirch);
  PoolParty(maplebirch);
  PartnerMedicine(maplebirch);
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-clinic-links'], passage: 'Hospital Foyer' });
}
