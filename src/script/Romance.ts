export default function Romance(maplebirch: typeof window.maplebirch): void {
  const { tool } = maplebirch;
  tool.macro.before('robinbully', function () {
    new maplebirch.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-robin-plans>>');
  });
  tool.macro.before('lemonade_stand_options', function () {
    new maplebirch.SugarCube.Wikifier(this.output, "<<deadwood-reblooms-robin-menu 'lemonade'>>");
  });
  tool.macro.before('robinChocolateOfferHelp', function () {
    new maplebirch.SugarCube.Wikifier(this.output, "<<deadwood-reblooms-robin-menu 'chocolate'>>");
  });
  tool.addTo('BeforeLinkZone', { widget: 'deadwood-reblooms-robin-savings', passage: "Robin's Room Entrance" });

  maplebirch.get('DeadwoodReblooms')!.debug.register('Romance', {
    title: ['Romance', '恋人'],
    tests: [
      ['Robin’s lemonade stand', '罗宾的柠檬水摊', "<<deadwood-reblooms-debug-robin 'lemonade'>>"],
      ['Robin’s hot chocolate stand', '罗宾的热巧克力摊', "<<deadwood-reblooms-debug-robin 'chocolate'>>"],
      ['Shopping with Robin', '陪罗宾添置设备', "<<deadwood-reblooms-debug-robin 'plans'>>"],
      ['Robin’s savings', '给罗宾留钱', "<<deadwood-reblooms-debug-robin 'savings'>>"],
      ['An evening with Robin and Adrian', '与罗宾和阿德里安同住', "<<deadwood-reblooms-debug-robin 'home'>>"],
      ['Adrian wants to talk alone', '同住时阿德里安要求单独谈', "<<deadwood-reblooms-debug-robin 'unease'>>"]
    ]
  });
}
