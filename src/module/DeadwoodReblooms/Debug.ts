import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

type DebugGroup = {
  title: [english: string, chinese: string];
  tests: [english: string, chinese: string, widget: string][];
};

const tab = 'deadwood-reblooms-debug';

export default class Debug {
  public static readonly groups = new Map<string, DebugGroup>();
  private static active: string;

  public static register(name: string, group: DebugGroup): void {
    if (group.tests.length && maplebirch.get(name)) this.groups.set(name, group);
  }

  public static init(maplebirch: MaplebirchCore): void {
    maplebirch.tool.wrap('debugContents', function (next) {
      if (!V.debug) return next();
      if (!Debug.groups.size) {
        if (V.debugMenu[1] === tab) V.debugMenu[1] = 'debugMain';
        return next();
      }
      if (!Debug.active) {
        Debug.active = Debug.groups.keys().next().value!;
        Debug.bind(maplebirch);
      }
      const favourites = new Map(V.debug_favourite?.map(item => [item.widgets[0], item]));
      const labels: string[] = [];
      for (const [name, group] of Debug.groups) {
        const title = lanSwitch(group.title);
        setup.debugMenu.eventList[`${tab}-${name}`] = group.tests.map(([en, cn, widget]) => {
          const label = lanSwitch(en, cn);
          const action = `<<if $debug and maplebirch.get("${name}")>>${widget}<</if>>`;
          const link: [string, string] = [`${title} · ${label}`, ''];
          const favourite = favourites.get(action);
          if (favourite) favourite.link = link;
          labels.push(label);
          return { link, widgets: [action] };
        });
      }
      next();
      const menu = $(this.output);
      menu.find('.overlayMenu ul').addClass('flex-wrap');
      menu.find('#debugEventsButton').parent().after($('<li class="d-grid">').wiki('<<deadwood-reblooms-debug-tab>>'));
      menu.wiki('<<deadwood-reblooms-debug-panel>>');
      menu.find(`#${tab} section a`).text(index => labels[index]);
      $(() => Debug.filter(document.getElementById(tab)!));
    });
  }

  private static filter(panel: HTMLElement): void {
    const query = V.debugMenu[2].trim().toLowerCase();
    const favourites = new Set(V.debug_favourite?.map(item => item.widgets[0]));
    for (const button of panel.querySelectorAll<HTMLButtonElement>('button[data-module]')) {
      const selected = button.dataset.module === Debug.active;
      button.classList.toggle('bg-color-debug-selected', selected && !query);
      button.setAttribute('aria-pressed', String(selected && !query));
    }
    let found = false;
    for (const group of panel.querySelectorAll<HTMLElement>('section[data-module]')) {
      group.querySelector('h4')!.hidden = !query;
      let visible = false;
      for (const [index, item] of setup.debugMenu.eventList[group.id].entries()) {
        const row = document.getElementById(`${group.id}-${index}`)!;
        row.hidden = !item.link[0].toLowerCase().includes(query);
        row.querySelector('.heart')?.classList.toggle('liked', favourites.has(item.widgets[0]));
        visible ||= !row.hidden;
      }
      group.hidden = query ? !visible : group.dataset.module !== Debug.active;
      found ||= !group.hidden;
    }
    panel.querySelector<HTMLElement>('small')!.hidden = found;
  }

  private static bind(maplebirch: MaplebirchCore): void {
    // 原版只认识固定的五个页签，切换和搜索共用此入口。
    const toggle = window.toggleClassDebug;
    window.toggleClassDebug = (selected, mode) => {
      toggle(selected, mode);
      $(() => {
        const panel = document.getElementById(tab);
        if (!panel) return;
        const open = V.debugMenu[1] === tab;
        document.getElementById(`${tab}Button`)!.classList.toggle('bg-color-debug-selected', open);
        panel.classList.toggle('hidden', !open);
        if (!open) return;
        $(panel).siblings('.overlayItem').addClass('hidden');
        Debug.filter(panel);
      });
    };
    // 原版跨段落缓存 outerHTML，委托到 document 才能在恢复后继续切换。
    $(document).on('click', `#${tab} button[data-module]`, function () {
      Debug.active = this.dataset.module!;
      if (V.debugMenu[2]) window.researchEvents('');
      else {
        Debug.filter(document.getElementById(tab)!);
        window.cacheDebugDiv();
      }
    });
    maplebirch.on(':language', () => {
      delete setup.debugMenu.cacheDebugDiv.debugOverlay;
      if (V.debug && document.getElementById(tab)) maplebirch.SugarCube.Wikifier.wikifyEval('<<replace "#debugOverlay">><<debugContents>><</replace>>');
    });
  }
}
