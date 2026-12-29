import traits from '../DeadwoodReblooms/Traits';

export default function Traits(core: typeof maplebirch): void {
  const trait = traits(core, 'transport', 'Knowledge Traits');
  const licence = () => {
    const school = V.Transport?.school;
    if (school?.motor_vehicle.licensed) return school.motorcycle.licensed ? 'full' : 'car';
    if (school?.motorcycle.licensed) return 'motorcycle';
  };
  core.tool.patch.traits.add(
    trait('car', 'lblue', () => licence() === 'car'),
    trait('motorcycle', 'lblue', () => licence() === 'motorcycle'),
    trait('full', 'green', () => licence() === 'full'),
    trait('night', 'purple', () => !!core.get('Transport')?.nightDriver)
  );
}
