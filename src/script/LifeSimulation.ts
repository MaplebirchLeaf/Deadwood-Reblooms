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
  tool.addTo('Journal', 'deadwood-reblooms-school-journal', 'deadwood-reblooms-history-journal', 'deadwood-reblooms-pool-party-journal');
  maplebirch.get('DeadwoodReblooms')!.debug.register('LifeSimulation', {
    title: ['Life Simulation', '模拟人生'],
    traits: "<<deadwood-reblooms-debug-life 'traits'>>",
    journal: "<<run maplebirch.get('LifeSimulation').preview('journal')>>",
    tests: [
      ['Symbiosis in combat', '共生战斗', "<<deadwood-reblooms-debug-life 'symbiosis'>>"],
      ['Gym training', '健身房训练', "<<deadwood-reblooms-debug-life 'gym'>>"],
      ['Morning duty', '校门值勤', "<<deadwood-reblooms-debug-life 'duty'>>"],
      ['Council presidency', '学生会长任命', "<<deadwood-reblooms-debug-life 'promotion'>>"],
      ['Dress code proposal', '校规提案', "<<deadwood-reblooms-debug-life 'policy'>>"],
      ['Student council', '学生会事务', "<<deadwood-reblooms-debug-life 'council'>>"],
      ['Final dress code review', '校规最终复核', "<<deadwood-reblooms-debug-life 'review'>>"],
      ['History exhibition · Red moon', '历史展览全程 · 血月画', "<<deadwood-reblooms-debug-life 'history'>>"],
      ['History exhibition · Snake woman', '历史展览全程 · 蛇女画', "<<deadwood-reblooms-debug-life 'snake'>>"],
      ['History exhibition · Opening day', '历史展览 · 开幕日', "<<deadwood-reblooms-debug-life 'opening'>>"],
      ['Missed exhibition deadline', '历史展览逾期', "<<deadwood-reblooms-debug-life 'late'>>"],
      ['Lake survey with Robin', '与罗宾勘察森林湖', "<<deadwood-reblooms-debug-life 'lake'>>"]
    ]
  });
  const trait = (id: string, has: () => boolean, title = 'School Traits', colour = 'green') => ({
    title,
    colour,
    has,
    name: () => maplebirch.t('deadwood-reblooms:LifeSimulation:' + id + ':name'),
    text: () => maplebirch.t('deadwood-reblooms:LifeSimulation:' + id + ':text')
  });
  tool.patch.traits.add(
    trait('academic:history', life.school.grades.honours.history),
    trait('school:trait:attendancePass', () => V.LifeSimulation.school.attendance_exempt),
    trait('school:trait:prefect', () => V.LifeSimulation.school.role === 'prefect'),
    trait('school:trait:president', () => V.LifeSimulation.school.role === 'president'),
    trait('symbiosis', () => life.symbiosis.unlocked, 'Special Traits', 'lewd')
  );
  const antique = () => {
    const t = (key: string) => maplebirch.t('deadwood-reblooms:LifeSimulation:history:antique:' + key);
    tool.patch.antiques.add('antiquegoldpriestess', {
      name: 'Golden Priestess Statuette',
      cn_name: '金制女祭司像',
      icon: 'antiques/antique-golden-priestess.png',
      hint: t('hint'),
      museum: t('museum'),
      journal: t('journal'),
      journalName: t('journalName')
    });
  };
  antique();
  maplebirch.on(':language', antique);
  // Widgets Rent 里还有两处注释掉的旧扣款逻辑。
  const missedRent = {
    srcmatch: /<<set \$bailey\.rent\.unpaidRentMoneyLifetime \+= \$bailey\.rent\.amount \+ \(\$bailey\.rent\.extraForChildren \|\| 0\)>>(?!\*\/)/,
    applyafter: "<<run maplebirch.get('LifeSimulation').rent.miss()>>",
    expected: 1
  };
  tool.inject({
    locationPassage: {
      "Bailey's Office Robin 2": [{ src: '<<set $bailey.rent.amount *= 2>>', to: '<<set $bailey.rent.amount += $bailey.rent.amount - $LifeSimulation.bailey_rent_debt>>', expected: 1 }],
      'Rent Refuse Robin': [missedRent],
      'Temple Bailey Refuse': [missedRent],
      'Farm Cottage Bailey Refuse 2': [missedRent],
      "Head's Office": [{ srcmatch: /<br>(?=\s*<<getouticon>>[^\n]*\$daily\.leighton\.pcWastedTime to true>>)/, applybefore: '<<deadwood-reblooms-school-office-options>>', expected: 1 }]
    },
    widgetPassage: {
      'Widgets Temple': [missedRent],
      'Widgets Rent': [missedRent, { src: '<<set $bailey.rent.timesRaised += 1>>', applyafter: '<<set $LifeSimulation.bailey_rent_debt to 0>>', expected: 1 }],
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
