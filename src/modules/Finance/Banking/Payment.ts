export default class Payment {
  public static price(amount: number, source?: unknown): number {
    const { inflation } = setup as typeof setup & { inflation?: { spendPrice(amount: number, source?: unknown): number } };
    return inflation?.spendPrice(amount, source) ?? amount;
  }

  public static cashPrice(amount: number, source?: string): number {
    const price = this.price(amount, source);
    return price <= V.money ? price : amount;
  }

  /** 按已确认的金额扣款，原版只记消费账。 */
  public static debitCash(amount: number, source?: string): void {
    window.statChange.money(-amount, source, { recordOnly: true });
    V.money -= amount;
  }
}
