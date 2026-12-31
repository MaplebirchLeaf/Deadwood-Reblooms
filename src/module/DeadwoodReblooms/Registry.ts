import Debug from './Debug';
import CelestialAnomalies from '@/assets/CelestialAnomalies/registry.yaml';
import NPCSidebarPortrait from '@/assets/NPCSidebarPortrait/registry.yaml';
import Breakthroughs from '@/assets/Breakthroughs/registry.yaml';
import Finance from '@/assets/Finance/registry.yaml';
import LifeSimulation from '@/assets/LifeSimulation/registry.yaml';
import Romance from '@/assets/Romance/registry.yaml';
import Temple from '@/assets/Temple/registry.yaml';
import MoreTransformations from '@/assets/MoreTransformations/registry.yaml';
import NPCTransformations from '@/assets/NPCTransformations/registry.yaml';
import Countryside from '@/assets/Countryside/registry.yaml';
import Equipment from '@/assets/Equipment/registry.yaml';
import BirdTower from '@/assets/BirdTower/registry.yaml';
import Transport from '@/assets/Transport/registry.yaml';
import StreetLife from '@/assets/StreetLife/registry.yaml';
import Resolve from '@/assets/Resolve/registry.yaml';

const modules = {
  CelestialAnomalies,
  NPCSidebarPortrait,
  Breakthroughs,
  Finance,
  LifeSimulation,
  Romance,
  Temple,
  MoreTransformations,
  NPCTransformations,
  Countryside,
  Equipment,
  BirdTower,
  Transport,
  StreetLife,
  Resolve
};

type Label = [en: string, cn: string];
type Test = [...Label, widget: string];
type Scene = [...Label, ...string[]] | [...Label, passage: string, time: number, ...string[]];
type Achievement = Parameters<typeof maplebirch.tool.patch.feats.add>[1] & {
  id: string;
  requires?: string;
  alternative?: string;
  altDesc?: Label;
  altDescCond?: string;
};

interface Menu {
  title: Label;
  achievements?: Achievement[];
  journal?: string[];
  sample?: string[];
  preview?: string;
  traits?: [widget: string, scene: string];
  panel?: string;
  debug?: Record<string, Record<string, Scene | { title: Label; scenes: Record<string, Scene> }>>;
  actions?: Test[];
}

export default function Registry(core: typeof maplebirch): void {
  const launch = (widget: string, id: string) => `<<deadwood-reblooms-debug-${widget} '${id}'>>`;
  for (const [name, yaml] of Object.entries(modules)) {
    const enabled = !!core.get(name);
    const menu = core.yaml.load(yaml) as Menu;
    for (const { id, requires, alternative, altDesc, altDescCond, ...feat } of menu.achievements ?? []) {
      if (!enabled && !(alternative && core.get(alternative))) continue;
      if (requires && !core.get(requires)) continue;
      core.tool.patch.feats.add(id, feat);
      // 原版按条件切换的描述不在框架的成就字段中。
      if (altDesc)
        core.once(':passagestart', () => {
          Object.defineProperties(setup.feats[id], {
            altDesc: { get: () => lanSwitch(...altDesc) },
            altDescCond: { value: altDescCond }
          });
        });
    }

    if (!enabled) continue;
    const folds: { title: Label; start: number; end: number }[] = [];
    const tests: Test[] = [];
    const routes: Record<string, [string, number]> = {};
    if (menu.journal) {
      core.tool.addTo('Journal', ...menu.journal.map(widget => 'deadwood-reblooms-' + widget));
      tests.push(['Preview all journal entries', '全日志预览', `<<run maplebirch.get('${name}').${menu.preview ?? 'debug.journal()'}>>`]);
    }
    if (menu.traits) tests.push(['Grant all traits', '一键获取全部特质', launch(...menu.traits)]);
    for (const [widget, scenes] of Object.entries(menu.debug ?? {})) {
      const disabled = new Set<string>();
      const add = (id: string, [en, cn, ...args]: Scene) => {
        const route: [string, number] | undefined = typeof args[1] === 'number' ? [args[0], args[1]] : undefined;
        const required = (route ? args.slice(2) : args) as string[];
        if (required.some(module => !core.get(module))) {
          disabled.add(id);
          return;
        }
        if (route) routes[id] = route;
        tests.push([en, cn, launch(widget, id)]);
      };
      for (const [id, entry] of Object.entries(scenes)) {
        if (Array.isArray(entry)) add(id, entry);
        else {
          const start = tests.length;
          for (const [key, scene] of Object.entries(entry.scenes)) add(key, scene);
          if (tests.length > start) folds.push({ title: entry.title, start, end: tests.length });
        }
      }
      // 原版收藏保留的是可执行宏。切换模块后，旧收藏也须遵守同一份依赖。
      if (disabled.size)
        core.tool.wrap('deadwood-reblooms-debug-' + widget, function (next) {
          if (!disabled.has(this.args[0])) return next();
        });
    }
    tests.push(...(menu.actions ?? []));
    const journal = (menu.sample ?? menu.journal ?? []).map(widget => `<<deadwood-reblooms-${widget}>>`).join('');
    if (tests.length) Debug.groups.set(name, { title: menu.title, panel: menu.panel, journal, tests, routes, folds });
  }
  Debug.init(core, Object.keys(modules));
}
