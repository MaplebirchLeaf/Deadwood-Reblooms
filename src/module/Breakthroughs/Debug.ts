import Debug from '../DeadwoodReblooms/Debug';
import type Breakthroughs from '../Breakthroughs';

export default class BreakthroughDebug {
  public constructor(private readonly module: Breakthroughs) {}

  public prepare(scene: 'mirror' | 'combat' | 'all'): void {
    Debug.stop();
    if (scene === 'all') return;
    const mirror = scene === 'mirror';
    const keys = ['Breakthroughs', 'arousal', 'stress', 'control', 'trauma', 'pain', 'hallucinogen', ...this.module.attributes];
    if (mirror) keys.push('tentnorth', 'tenteast', 'tentportalnorth', 'tentportaleast', 'tentacleEntrance');
    else keys.push('masochism', 'sadism', 'masochism_level', 'sadism_level', 'specialTransform', 'angel', 'fallenangel', 'demon', 'angelbuild', 'fallenbuild', 'demonbuild', 'transformationParts');
    const passages = mirror ? /^(?:Deadwood Reblooms Deviancy Mirror |Tentacle |Passout Tentacle World )/ : /^(?:Deadwood Reblooms Breakthrough Combat|The Pod(?: Finish)?)$/;
    Debug.isolate('Breakthroughs', passages, keys, [], () => {
      if (!mirror && V.combat) maplebirch.SugarCube.Wikifier.wikifyEval('<<endcombat>>');
    });
  }
}
