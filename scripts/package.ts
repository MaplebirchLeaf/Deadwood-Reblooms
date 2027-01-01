import ImagePacks from '../src/compat/ImagePacks';
import path from 'node:path';
import { mkdir, readFile } from 'node:fs/promises';
import { createAudioPackPackage, createImagePack, createZipPackage, type PackageAsset } from './zip';

async function isSameFile(filePath: string, buffer: Buffer): Promise<boolean> {
  try {
    const current = await readFile(filePath);
    return current.byteLength === buffer.byteLength && current.equals(buffer);
  } catch {
    return false;
  }
}

async function writeChanged(packageDir: string, asset: PackageAsset, force: boolean): Promise<void> {
  const target = path.join(packageDir, asset.fileName);
  if (!force && (await isSameFile(target, asset.buffer))) {
    console.log(`Package unchanged: ${target}`);
    return;
  }
  await Bun.write(target, asset.buffer);
  console.log(`Package generated: ${target}`);
}

const rootDir = path.join(import.meta.dir, '..');
const packageDir = path.join(rootDir, 'package');
await mkdir(packageDir, { recursive: true });
const force = Bun.argv.includes('--force');
await writeChanged(packageDir, await createZipPackage(rootDir), force);
for (const pack of ImagePacks.packs) await writeChanged(packageDir, await createImagePack(rootDir, pack), force);
await writeChanged(packageDir, await createAudioPackPackage(rootDir), force);
