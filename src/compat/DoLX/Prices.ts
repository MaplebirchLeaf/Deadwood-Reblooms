export default class Prices {
  // 手机、出行等独立模块在关闭金融时仍按底包的标价与刷卡范围结账。
  public static spend(amount: number, source?: unknown): number {
    return setup.inflation?.spendPrice(amount, source) ?? amount;
  }

  public static cardBalance(source: string): number {
    return setup.hbsc?.cardBalance(source) ?? 0;
  }

  public static register(core: typeof maplebirch): void {
    const finance = core.get('Finance');
    core.tool.onInit(() => {
      // 果园按合约原价收取押金、工钱与设备费。
      if (core.get('Countryside')) setup.inflation.EXCLUDED_SOURCES.pushUnique('orchard');
      const bank = setup.hbsc;
      // 地下武器商只收现金。即便停用金融，也不能通过服装店的结账入口刷卡。
      if (core.get('StreetLife')) {
        const card = bank.cardBalance.bind(bank);
        bank.cardBalance = (source: string) => (source === 'clothes' && V.passage === 'Deadwood Reblooms Street Weapon Shop' ? 0 : card(source));
      }
      if (!finance) return;
      // 商店、数量选择与通胀试算共用同一余额，HBSC 的可用额度仍由 cardBalance 判定。
      const balance = bank.paymentBalance.bind(bank);
      bank.paymentBalance = (source: string) => (V.Finance ? finance.payment.available(source) : balance(source));
    });
  }
}
