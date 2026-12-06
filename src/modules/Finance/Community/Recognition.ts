import type Finance from '../../Finance';

type Reader = 'Bailey' | 'Leighton' | 'Landry' | 'Avery';

export interface RecognitionState {
  awarded: Record<string, number>;
  remarks: Partial<Record<Reader, true>>;
}

export default class Recognition {
  public constructor(private readonly finance: Finance) {}

  public preInit(): void {
    this.finance.core.tool.addTo(
      'BeforeLinkZone',
      { passage: "Bailey's Office", widget: "deadwood-reblooms-public-remark 'Bailey'" },
      { passage: "Head's Office", widget: "deadwood-reblooms-public-remark 'Leighton'" },
      { passage: 'Pub Landry', widget: "deadwood-reblooms-public-remark 'Landry'" }
    );
  }

  public remark(name: Reader): boolean {
    if (!V.Finance || V.replayScene || V.statFreeze || V.combat || V.possessed || V.eventforced || V.nextPassage || V.nextPassageCheck || !V.npc?.includes(name)) return false;
    const { company, state } = this.finance;
    const remarks = state.recognition.remarks;
    if (remarks[name]) return false;
    const named = state.donations.named;
    const ready = {
      Bailey: Time.hour >= 7 && Time.hour < 10 && T.options === 1 && (company.executive || named.orphanage >= 500000),
      Leighton: V.daily.school.headInterrupted !== 1 && named.school >= 500000,
      Landry: company.executive && V.phase === 1,
      Avery: company.executive && company.avery.available
    };
    if (!ready[name]) return false;
    remarks[name] = true;
    return true;
  }

  // 逐日补算传入实际日期，手动互动默认使用当前日期。
  public award(kind: 'business' | 'good' | 'social', key: string, amount: number, interval = 7, day = Math.floor(Time.days)): void {
    if (V.replayScene || V.statFreeze) return;
    const awarded = this.finance.state.recognition.awarded;
    if (awarded[key] != null && day - awarded[key] < interval) return;
    awarded[key] = day;
    this.finance.core.SugarCube.Wikifier.wikifyEval(`<<fame${kind} ${amount} null true>>`);
  }
}
