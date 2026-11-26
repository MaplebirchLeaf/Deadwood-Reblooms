import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

export function wrap(core: MaplebirchCore, ...args: Parameters<MaplebirchCore['tool']['macro']['wrap']>): void {
  const { tool } = core;
  // 已发布的框架仍从 macro 提供同一个包装入口。
  if ('wrap' in tool && typeof tool.wrap === 'function') tool.wrap(...args);
  else tool.macro.wrap(...args);
}
