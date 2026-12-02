import Robin from './NPCTransformations/Robin';
import Sydney from './NPCTransformations/Sydney';

export default class NPCTransformations {
  public readonly robin: Robin;
  public readonly sydney: Sydney;

  public constructor(private readonly core: typeof maplebirch) {
    this.robin = new Robin(core);
    this.sydney = new Sydney(core);
  }

  public preInit(): void {
    const { core } = this;
    this.robin.preInit();
    this.sydney.preInit();
    core.npc.Transformation.add('Gwylan', 'fox', {
      levels: [1],
      type: 'fox',
      parts: { fox_ears: {}, fox_tail: {} },
      sidebar(nnpc) {
        const visible = (part: 'ears' | 'tail') => !!core.get('NPCSidebarPortrait') && ['visible', 'revealed'].includes(T.gwylanTF?.[part]);
        nnpc.fox_ears_type = visible('ears') ? 'default' : 'disabled';
        nnpc.fox_tail_type = visible('tail') ? 'default' : 'disabled';
      }
    });
  }
}

declare module '@scml-dol-maplebirch/types' {
  interface Extensions {
    readonly NPCTransformations: NPCTransformations;
  }
}
