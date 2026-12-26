import type RobinTemple from '../Temple';

export default class Clasp {
  public constructor(private readonly temple: RobinTemple) {}

  // 只由约旦拆除神殿发的那一套，保留其它来源的装置。
  public get action(): '' | 'remove' | 'refit' {
    const { anus, vagina, penis } = C.npc.Robin.chastity;
    if (!anus && !vagina && !penis) return 'refit';
    return V.Romance.robin.temple.clasp_equipped && anus === 'anal shield' && vagina === 'chastity belt' && penis === 'chastity belt' ? 'remove' : '';
  }

  public get fee(): number {
    return this.action === 'remove' && V.Romance.robin.temple.temple_promised !== 'Robin' && this.temple.trial.virgin ? 8000 : 0;
  }

  public get ready(): boolean {
    const request = V.Romance.robin.temple.clasp_request;
    return !!request && this.action === request && this.temple.canPray && this.temple.jordanAvailable && this.temple.free(request === 'remove' ? 15 : 5);
  }
}
