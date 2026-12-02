type WingTouch = 'feathered_wings' | 'mixed_wings' | 'membrane_wings';

export default class Sydney {
  public constructor(private readonly core: typeof maplebirch) {}

  public get wingTouch(): WingTouch | undefined {
    if (!V.settings.transformDivineEnabled || V.sydneyromance !== 1 || V.statFreeze || V.frozenValues || V.replayScene || V.combat || V.possessed || V.nextPassage || V.nextPassageCheck) return;
    if (C.npc.Sydney?.init !== 1 || C.npc.Sydney.state !== 'active' || window.pcAreArmsBound('any')) return;

    const transformation = this.core.npc.Transformation;
    const form = transformation.type('Sydney');
    if (form !== 'angel' && form !== 'fallen' && form !== 'demon') return;
    if (transformation.level('Sydney', form) < (form === 'fallen' ? 1 : 6)) return;

    const visible = (type: 'angel' | 'fallenAngel' | 'demon' | 'bird') => window.isPartEnabled(V.transformationParts?.[type]?.wings ?? 'disabled');
    const membrane = V.demon >= 6 && visible('demon');
    const feathers = (V.angel >= 6 && visible('angel')) || (V.fallenangel >= 2 && visible('fallenAngel')) || (V.settings.transformAnimalEnabled && V.harpy >= 6 && visible('bird'));
    if (!membrane && !feathers) return;
    if (form === 'demon' && membrane) return 'membrane_wings';
    return form === 'demon' || membrane ? 'mixed_wings' : 'feathered_wings';
  }

  public preInit(): void {
    const { core } = this;
    const forms = {
      angel: { levels: [25, 30, 35, 40, 45, 50], parts: { angel_halo: 4, angel_wings: 6 } },
      fallen: { levels: [1, 21, 31], parts: { fallen_halo: 1, fallen_wings: 1 } },
      demon: { levels: [5, 10, 15, 20, 25, 30], max: 100, parts: { demon_horns: 2, demon_tail: 4, demon_wings: 6 } }
    } as const;

    for (const [form, config] of Object.entries(forms)) {
      core.npc.Transformation.add('Sydney', form, {
        ...config,
        type: form,
        // 保留原图配色，避免羽翼和光环被悉尼的发色染色。
        parts: Object.fromEntries(Object.entries(config.parts).map(([part, level]) => [part, { level, filter: {} }])),
        sidebar(nnpc, state) {
          const visible = !!core.get('NPCSidebarPortrait') && V.settings.transformDivineEnabled;
          for (const [part, level] of Object.entries(config.parts)) nnpc[`${part}_type`] = visible && state.level >= level ? 'default' : 'disabled';
          if (form === 'fallen' && visible && state.level >= 3) nnpc.fallen_wings_type = 'fallenplus';
          if (form !== 'demon' || !visible) return;
          const colour = window.Transformations?.defaults?.demon.colour;
          if (!colour) return;
          const filter = {
            blend: ColourUtils.toHslString(colour),
            blendMode: 'hard-light',
            brightness: 0,
            contrast: 1,
            desaturate: false
          };
          for (const part of Object.keys(config.parts)) nnpc.tf_filters![part] = filter;
        }
      });
    }

    core.dynamic.regTimeEvent('onDay', 'sydney-divine', {
      exact: true,
      action({ prevDate, currentDate }) {
        // 框架跨多日只发一次事件，日范围交给 Twee 按当前人物状态结算。
        const seconds = TimeConstants.secondsPerDay;
        core.SugarCube.Wikifier.wikifyEval(`<<deadwood-reblooms-sydney-divine ${Math.floor(prevDate!.timeStamp / seconds)} ${Math.floor(currentDate!.timeStamp / seconds)}>>`);
      }
    });
  }
}
