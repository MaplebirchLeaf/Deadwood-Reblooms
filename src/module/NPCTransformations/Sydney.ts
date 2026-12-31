import Invitations from '../DeadwoodReblooms/Invitations';
import Reactions from '../DeadwoodReblooms/Reactions';
import dialogue from '@/assets/NPCTransformations/sydney.yaml';

const forms = {
  angel: { levels: [25, 30, 35, 40, 45, 50], parts: { angel_halo: 4, angel_wings: 6 } },
  fallen: { levels: [1, 21, 31], parts: { fallen_halo: 1, fallen_wings: 1 } },
  demon: { levels: [5, 10, 15, 20, 25, 30], parts: { demon_horns: 2, demon_tail: 4, demon_wings: 6 } }
} as const;

export default class Sydney {
  private readonly lines = new Reactions(dialogue);

  public static get corrupt(): boolean {
    if (C.npc.Sydney.init !== 1) return false;
    window.statusCheck('Sydney');
    return T.sydneyStatus.includes('corrupt');
  }

  public apply(core: typeof maplebirch): void {
    for (const [type, { levels, parts }] of Object.entries(forms)) {
      core.npc.Transformation.add('Sydney', type, {
        levels,
        type,
        parts: Object.fromEntries(Object.entries(parts).map(([part, level]) => [part, { level, filter: {} }])),
        sidebar: (npc, state) => {
          if (!V.settings.transformDivineEnabled) {
            for (const part of Object.keys(parts)) npc[`${part}_type`] = 'disabled';
            return;
          }
          if (type === 'fallen' && state.level === 3) npc.fallen_wings_type = 'fallenplus';
          else if (type === 'demon') {
            const { h, s, l } = window.Transformations!.defaults!.demon.colour!;
            const blend = `hsl(${h}, ${s}%, ${l}%)`;
            for (const part of Object.keys(parts)) npc.tf_filters![part] = { blend, blendMode: 'hard-light' };
          }
          // 血翼是一整张图，复用框架的膜翼姿势和遮罩，保留光环、角和尾巴。
          const wings = this.chimera(type, state.level);
          if (!wings) return;
          npc[`${type}_wings_type`] = 'disabled';
          npc.demon_wings_type = wings;
          npc.tf_filters!.demon_wings = {};
        }
      });
    }

    core.char.use(
      'post',
      ({ maplebirch: { nnpc, previous } }, model) => {
        for (const actor of [nnpc, previous]) {
          if (actor?.name !== 'Sydney' || !['angel', 'fallen', 'fallenplus', 'demon'].includes(actor.demon_wings_type)) continue;
          const layer = model!.layers[actor === nnpc ? 'nnpc_demon_wings' : 'nnpc_previous_demon_wings'];
          if (layer?.show) layer.src = `img/transformations/vampire/wings-${actor.demon_wings_state}/${actor.demon_wings_type}.png`;
        }
      },
      'main'
    );

    core.dynamic.Time.add('onDay', 'deadwood-reblooms-sydney-divine', {
      exact: true,
      cond: () => this.active,
      action: data => this.advance(core.dynamic.Time.periods(data, TimeConstants.secondsPerDay))
    });
    core.tool.macro.after('takeNPCVirginity', () => {
      if (this.active && !C.npc.Sydney.virginity.temple) this.fall();
    });
    // 原版在返回长椅的选项前会重置 phase。
    core.tool.macro.before('temple_effects', () => {
      if (V.passage === 'Temple Sydney Pray' && V.phase === 2) T.salvation = true;
    });
    core.tool.macro.before('sydneyOptions', function () {
      if (['Temple Sydney', 'Library Rental Counter', 'Temple Sydney Pray'].includes(V.passage)) new core.SugarCube.Wikifier(this.output, '<<deadwood-reblooms-sydney-divine>>');
    });
  }

  private get active(): boolean {
    const npc = C.npc.Sydney;
    return V.settings.transformDivineEnabled && npc.init === 1 && npc.state === 'active' && !V.statFreeze && !V.frozenValues && !V.replayScene;
  }

  private fall(): void {
    const tf = maplebirch.npc.Transformation;
    if (tf.level('Sydney', 'angel') === 6) tf.set('Sydney', 'fallen', 1);
    tf.clear('Sydney', 'angel');
  }

  private advance(days: number): void {
    const tf = maplebirch.npc.Transformation;
    const { virginity, corruption, purity } = C.npc.Sydney;
    if (!virginity.temple) this.fall();
    const pure = virginity.vaginal === true && virginity.penile === true ? 100 : 99;
    for (let i = 0; i < days; i++) {
      const fallen = tf.level('Sydney', 'fallen');
      if (fallen === 3) return;
      if (!fallen && !tf.level('Sydney', 'demon')) {
        if (virginity.temple) tf.build('Sydney', 'angel', (purity >= pure ? 1 : -1) * (days - i));
        return;
      }
      // 堕落期间才会累积恶魔进度。退回五点以下时先恢复黑翼。
      const demon = tf.build('Sydney', 'demon', corruption >= 50 ? 1 : -1);
      if (demon.level) {
        if (fallen) tf.clear('Sydney', 'fallen');
      } else if (!fallen) tf.set('Sydney', 'fallen', 1);
      else {
        const grace = tf.build('Sydney', 'fallen', purity >= 90 ? 1 : -1);
        if (!grace.build) tf.set('Sydney', 'fallen', 1);
        if (grace.level === 3) tf.clear('Sydney', 'demon');
      }
    }
  }

  // 同伴可以同时是血族。只读神圣转化，避免最高等级覆盖另一条线。
  public get form() {
    if (!this.active || V.ivoryWraith.mimic.npc === 'Sydney') return;
    const tf = maplebirch.npc.Transformation;
    for (const type of ['fallen', 'angel', 'demon'] as const) {
      const level = tf.level('Sydney', type);
      if (level) return { type, level };
    }
  }

  private chimera(type: string, level: number) {
    if (level < (type === 'fallen' ? 1 : 6) || !maplebirch.get('MoreTransformations') || maplebirch.npc.Transformation.level('Sydney', 'vampire') < 2) return;
    return type === 'fallen' && level === 3 ? 'fallenplus' : type;
  }

  public notice(): string {
    const form = this.form;
    if (!form || V.NPCList[0]?.fullDescription !== 'Sydney' || !Invitations.routine('Sydney')) return '';
    const { type, level } = form;
    const stage = Object.entries(forms[type].parts)
      .reverse()
      .find(([, at]) => level >= at)?.[0];
    if (!stage) return '';
    const mixed = this.chimera(type, level);
    const scene = mixed ? 'chimera_' + mixed : type === 'fallen' && level === 3 ? 'forgiven' : stage;
    const site = V.location === 'school' ? 'library' : 'temple';
    if (!maplebirch.npc.memory('Sydney').record('deadwood-reblooms:divine', undefined, scene + ':' + site)) return '';
    return this.lines.line(['Sydney'], scene, site);
  }

  public get wings(): string | undefined {
    const form = this.form;
    if (!form || (form.type !== 'fallen' && form.level < 6) || V.sydneyromance !== 1 || pcAreArmsBound('any') || V.possessed || V.combat) return;
    const membrane = isTransformationPartEnabled('demon', 'wings') || (maplebirch.get('MoreTransformations') && isTransformationPartEnabled('vampire', 'wings'));
    const feather =
      isTransformationPartEnabled('angel', 'wings') ||
      isTransformationPartEnabled('fallenAngel', 'wings') ||
      (V.settings.transformAnimalEnabled && (isTransformationPartEnabled('bird', 'wings') || (maplebirch.get('MoreTransformations') && isTransformationPartEnabled('raven', 'wings'))));
    if (form.type === 'demon' || this.chimera(form.type, form.level)) return membrane ? 'membranes' : feather ? 'mixed' : undefined;
    return feather ? 'feathers' : membrane ? 'mixed' : undefined;
  }
}
