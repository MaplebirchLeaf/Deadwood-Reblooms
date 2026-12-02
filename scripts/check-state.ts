import { mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { load, YAMLException } from 'js-yaml';

const root = resolve(import.meta.dir, '..');
const stateDir = 'src/assets/state';
const templateTypes = join(root, 'src/modules/StateTemplates');
const lines = [`import type { StateTemplateInputs } from ${JSON.stringify(templateTypes)};`, 'export default {'];
const locations = new Map<number, { file: string; field: string }>();
const ancestors = new Set<object>();

// 每个对象键和数组元素各占一行，便于把 TS 诊断定位回 YAML 字段。
function writeValue(file: string, field: string, key: string, value: unknown, depth: number): void {
  const indent = '  '.repeat(depth);
  locations.set(lines.length + 1, { file, field });
  if (value === null || typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number') {
    const literal = typeof value === 'string' ? JSON.stringify(value) : String(value);
    lines.push(`${indent}${key}${literal},`);
    return;
  }
  const array = Array.isArray(value);
  if (typeof value !== 'object' || (!array && Object.getPrototypeOf(value) !== Object.prototype)) {
    throw new Error(`${file}${field ? ` (${field})` : ''}: expected a plain save value`);
  }
  if (ancestors.has(value)) throw new Error(`${file}${field ? ` (${field})` : ''}: cyclic YAML alias`);
  ancestors.add(value);
  lines.push(`${indent}${key}${array ? '[' : '{'}`);
  for (const [child, entry] of Object.entries(value)) {
    const path = array ? `${field}[${child}]` : field ? `${field}.${child}` : child;
    writeValue(file, path, array ? '' : `${JSON.stringify(child)}: `, entry, depth + 1);
  }
  ancestors.delete(value);
  locations.set(lines.length + 1, { file, field });
  lines.push(`${indent}${array ? ']' : '}'},`);
}

for (const name of readdirSync(join(root, stateDir))
  .filter(name => name.endsWith('.yaml'))
  .sort()) {
  const file = `${stateDir}/${name}`;
  let value: unknown;
  try {
    value = load(readFileSync(join(root, file), 'utf8'), { filename: file });
  } catch (error) {
    if (!(error instanceof YAMLException)) throw error;
    console.error(error.message);
    process.exitCode = 1;
    continue;
  }
  writeValue(file, '', `${JSON.stringify(name.slice(0, -5))}: `, value, 1);
}
if (process.exitCode) process.exit(process.exitCode);
lines.push('} satisfies StateTemplateInputs;');

const scratch = mkdtempSync(join(tmpdir(), 'deadwood-state-'));
try {
  const fixture = join(scratch, 'state.ts');
  const project = join(scratch, 'tsconfig.json');
  // TypeScript 从临时项目目录查找 tsconfig 中声明的类型包。
  symlinkSync(join(root, 'node_modules'), join(scratch, 'node_modules'), 'junction');
  writeFileSync(fixture, lines.join('\n'));
  writeFileSync(project, JSON.stringify({ extends: join(root, 'tsconfig.json'), files: [fixture] }));
  const result = Bun.spawnSync([process.execPath, 'run', '--silent', 'tsc', '--noEmit', '--pretty', 'false', '--project', project], { cwd: root, stderr: 'inherit' });
  for (const line of result.stdout.toString().trimEnd().split('\n')) {
    if (!line) continue;
    const match = /^(.*)\((\d+),\d+\): (.*)$/.exec(line);
    if (!match || resolve(root, match[1]) !== fixture) {
      console.error(line);
      continue;
    }
    const diagnostic = match[3];
    const location = locations.get(Number(match[2]));
    const missing = /Property '([^']+)' is missing in type/.exec(diagnostic)?.[1];
    const file = location?.file ?? (missing ? `${stateDir}/${missing}.yaml` : stateDir);
    const field = [location?.field, location ? missing : undefined].filter(Boolean).join('.');
    console.error(`${file}${field ? ` (${field})` : ''}: ${diagnostic}`);
  }
  if (!result.success) process.exitCode = result.exitCode || 1;
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
