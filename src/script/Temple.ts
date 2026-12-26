import Choir from './Temple/Choir';
import Allowance from './Temple/Allowance';
import Duties from './Temple/Duties';
import Wraith from './Temple/Wraith';

export default function Temple(core: typeof maplebirch): void {
  Wraith(core);
  Choir(core);
  Duties(core);
  Allowance(core);
}
