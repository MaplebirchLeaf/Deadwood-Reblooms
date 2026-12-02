import type { MeteorShowerState } from '../CelestialAnomalies/MeteorShower';
import type { SolarEclipseState } from '../CelestialAnomalies/SolarEclipse';

export interface CelestialAnomaliesState {
  solar_eclipse: SolarEclipseState;
  meteor_shower: MeteorShowerState;
}
