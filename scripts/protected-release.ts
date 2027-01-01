import ImagePacks from '../src/compat/ImagePacks';
import path from 'node:path';
import { modPackageInfo } from './zip';

const root = path.resolve(import.meta.dir, '..');
const tools = path.resolve(root, '../Dol-Mod-Protection-Tools');
const tool = await Bun.file(path.join(tools, 'package.json')).json();
if (tool.name !== 'dol-mod-protection-tools' || !Bun.semver.satisfies(tool.version, '~1.1.0')) throw new Error('Expected local DoL Mod Protection Tools 1.1.x');

const { name, gameVersion, version } = await modPackageInfo(root);
for (const suffix of ['', '-audio', ...ImagePacks.packs.map(pack => '-' + pack.suffix)]) {
  const base = path.join(root, 'package', `${name}${suffix}-${gameVersion}-v${version}`);
  await Bun.$`${process.execPath} run modpack ${base + '.mod.zip'} --out ${base + '.modpack'} --no-credential-password --force`.cwd(tools);
}
