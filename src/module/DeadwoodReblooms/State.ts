import type { Extensions } from '@scml-dol-maplebirch/types';

type ModuleName = keyof Extensions & keyof typeof V & string;
type OnReady = (...args: MaplebirchEvents[':variable']) => void;

interface Migration {
  beforeBackComp?(): void;
  beforeFill?(): void;
  afterFill?(): void;
}

const migrations = import.meta.glob<Migration>('../../migrations/*.ts', { eager: true });

export default function bindState<K extends ModuleName>(core: typeof maplebirch, name: K, defaults: (typeof V)[K], ready?: OnReady): void {
  const migration = migrations[`../../migrations/${name}.ts`];
  const fields = { [name]: defaults };
  if (migration?.beforeBackComp) core.tool.macro.before('backComp', migration.beforeBackComp, ':storyinit');
  core.on(':variable', source => {
    // 旧字段先改名，补齐结构后再合并进度，最后才让玩法读取存档。
    const load = source === 'backComp';
    if (load) migration?.beforeFill?.();
    core.utils.fill(V, fields);
    if (load) migration?.afterFill?.();
    ready?.(source);
  });
}
