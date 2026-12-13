export default function (maplebirch: typeof window.maplebirch): void {
  maplebirch.tool.addTo(
    'CustomLinkZone',
    { widget: [1, 'deadwood-reblooms-sydney-garden-work-link'], passage: 'Temple Garden' },
    { widget: [-1, 'deadwood-reblooms-sydney-temple-links'], passage: 'Temple' }
  );
  maplebirch.tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-sydney-quarters-work-link', passage: 'Temple Quarters' });
}
