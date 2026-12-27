export default function LakeMason(core: typeof maplebirch): void {
  core.tool.addTo('CustomLinkZone', { widget: [0, 'deadwood-reblooms-lake-mason'], passage: 'Lake Mason' }, { widget: [-1, 'deadwood-reblooms-lake-mason'], passage: 'Mason In Pond' });
}
