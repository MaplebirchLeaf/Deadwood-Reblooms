export default function Traits(core: typeof maplebirch): void {
  const trait = (id: string, colour: string, has: () => boolean) => {
    const key = `deadwood-reblooms:transport:trait:${id}:`;
    return { title: 'Knowledge Traits', colour, name: () => core.t(key + 'name'), text: () => core.t(key + 'text'), has };
  };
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
