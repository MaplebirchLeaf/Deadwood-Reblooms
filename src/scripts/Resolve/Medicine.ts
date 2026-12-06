export default function Medicine(maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo('CustomLinkZone', { widget: [-1, 'deadwood-reblooms-medicine-shop'], passage: 'Pharmacy' });
  maplebirch.tool.addTo('SchoolMarksText', 'deadwood-reblooms-medicine-learning-bonus');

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
