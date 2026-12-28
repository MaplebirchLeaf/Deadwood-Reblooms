export default class Allowance {
  /** 原版津贴、司祭补贴与已完成的唱诗收入均以便士结算。 */
  public due(): number {
    const stipend = V.grace > 0 && V.temple_rank === 'priest' ? 5000 : 0;
    return V.grace * 4000 + stipend + V.Temple.choir.bonus;
  }

  public settle(): number {
    if (V.grace <= 0) return 0;
    const amount = this.due();
    V.Temple.choir.bonus = 0;
    return amount;
  }
}
