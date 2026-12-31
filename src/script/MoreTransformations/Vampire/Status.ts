export default function Status(core: typeof maplebirch): void {
  const { tool } = core;
  tool.addTo('CaptionAfterDescription', 'deadwood-reblooms-vampire-condition');
  tool.addTo('StatusBar', 'deadwood-reblooms-vampire-blood');
  tool.addTo('MobileStats', "deadwood-reblooms-vampire-condition 'mobile'", "deadwood-reblooms-vampire-blood 'mobile'");
}
