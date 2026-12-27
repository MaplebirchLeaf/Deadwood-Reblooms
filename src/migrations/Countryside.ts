import type { OrchardState } from '@/module/Countryside/Orchard';

export default function convertOrchard(orchard: OrchardState): void {
  // 购置时间和批次保留。只移除自动设备的旧开关，不动酒坊本身的 installed。
  const line = orchard.winery.automation;
  if ('installed' in line) delete line.installed;
  if ('contract_result' in orchard) delete orchard.contract_result;
}
