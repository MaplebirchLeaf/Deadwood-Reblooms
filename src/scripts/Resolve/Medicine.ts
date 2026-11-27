import { MEDICINES } from '../../modules/Resolve/Medicine';

export default function Medicine(maplebirch: typeof window.maplebirch): void {
  const medicine = () => maplebirch.get('Resolve')!.medicine;

  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-medicine-shop'], passage: 'Pharmacy' });
  maplebirch.tool.addTo('SchoolMarksText', 'deadwood-reblooms-medicine-learning-bonus');

  maplebirch.tool.patch.traits.add(
    ...MEDICINES.flatMap(item => [
      {
        title: 'Medicinal Traits',
        name: () => lanSwitch(item.name[0], item.name[1]),
        colour: 'green',
        has: () => medicine().active(item.id),
        text: () => lanSwitch(`You have taken ${item.name[0]}. ${item.description[0]}`, `你已经服用了${item.name[1]}。${item.description[1]}`)
      },
      {
        title: 'Medicinal Traits',
        name: () => lanSwitch(`${item.name[0]} dependence`, `${item.name[1]}依赖`),
        colour: 'purple',
        has: () => medicine().level(item.id) > 0,
        text: () => {
          const level = medicine().level(item.id);
          if (level === 1) return lanSwitch('You are beginning to rely on these tablets. Going without can leave you uneasy.', '你开始依赖这些药片，停用后可能感到不安。');
          return level === 2
            ? lanSwitch('You have become accustomed to these tablets. Some effects have weakened, and going without leaves you uneasy.', '你已经习惯了这些药片，部分药效有所减弱，停用后会感到不安。')
            : lanSwitch(
                'You find it difficult to go without these tablets. Some effects have weakened, and the dependence takes longer to subside.',
                '你已经很难离开这些药片，部分药效有所减弱，依赖也需要更长时间才能消退。'
              );
        }
      }
    ])
  );
  maplebirch.tool.inject({
    locationPassage: {
      "Doctor Harper's Office": [
        // 已敲门并载入哈珀，原版诊疗事件尚未开始。中英文共用这个逻辑锚点。
        {
          src: '<<if !$harper_appointments.hypnosis_intro>>',
          applybefore: '<<deadwood-reblooms-medicine-review>>\n\n',
          expected: 1
        }
      ]
    },
    widgetPassage: {
      'Widgets Sleep': [
        {
          src: '<<if !($sleeptrouble is 1 and $controlled is 0 and !$hypnosis_traits.slumber)>>',
          to: '<<if !($sleeptrouble is 1 and $controlled is 0 and !$hypnosis_traits.slumber) or maplebirch.get("Resolve")?.medicine.sleepy>>',
          expected: 1
        }
      ]
    }
  });
}
