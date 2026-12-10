export default class Allowance {
  /** 原版津贴、司祭补贴与已完成的唱诗收入均以便士结算。 */
  public due(base = V.grace * 4000): number {
    const stipend = V.grace > 0 && V.temple_rank === 'priest' ? 5000 : 0;
    return base + stipend + V.Temple.choir.bonus;
  }

  public settle(base = V.grace * 4000): number {
    if (V.grace <= 0) return 0;
    const amount = this.due(base);
    V.Temple.choir.bonus = 0;
    return amount;
  }
}
