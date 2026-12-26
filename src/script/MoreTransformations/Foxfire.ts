type Tentacle = { type: string; shaft: string | number; tentaclehealth: number; fullDesc: string };

export default function Foxfire(core: typeof maplebirch): void {
  const forms = core.get('MoreTransformations')!;
  // 放逐可能连击。只按这只触手的放逐记录算一次，踢打和其他伤害不参与。
  core.tool.macro.wrap('effectstentacleadv', function (next) {
    if (!forms.foxfire || !V.angelBanish || V.combat !== 1) return next();
    const uses = V.angelBanish;
    const before = V.combat_tentacle_record?.banish ?? 0;
    const result = next();
    if (V.angelBanish >= uses) return result;
    const damage = Math.floor((V.combat_tentacle_record.banish - before) / 4);
    if (damage <= 0) return result;
    const target = Object.values(V.tentacles as Record<string, Tentacle>).find(
      part => part !== this.args[0] && part?.tentaclehealth > 0 && part.shaft !== 'finished' && ['tentacle', 'vine', 'root', 'shoot', 'tendril'].includes(part.type)
    );
    if (target) {
      target.tentaclehealth -= damage;
      T.foxfire = { target, damage };
      $(this.output).wiki('<<deadwood-reblooms-foxfire>>');
    }
    return result;
  });
}
