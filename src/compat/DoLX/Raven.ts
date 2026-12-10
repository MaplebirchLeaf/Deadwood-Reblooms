import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export default function Raven(core: MaplebirchCore): void {
  const raven = core.get('MoreTransformations')?.Raven;
  if (!raven) return;

  core.tool.wrap('tfDescValidList', next => {
    const selected = V.tfDesc?.primary;
    const result = next();
    const level = V.maplebirch.transformation.raven?.level ?? 0;
    if (raven.transformation.parts.some(part => level >= part.tfRequired)) {
      V.tfDescValid.push('raven');
      if (selected === 'raven') V.tfDesc.primary = selected;
    }
    return result;
  });

  core.once(':storyready', () => {
    const { descriptionComboMenuLabel, descriptionComboLabel } = Transformations;
    if (!descriptionComboMenuLabel || !descriptionComboLabel) return;
    Transformations.descriptionComboMenuLabel = id => (id === 'raven' ? lanSwitch('Raven', '渡鸦') : descriptionComboMenuLabel.call(Transformations, id));
    Transformations.descriptionComboLabel = id => (id === 'raven' ? lanSwitch('a raven', '渡鸦') : descriptionComboLabel.call(Transformations, id));
  });
}
