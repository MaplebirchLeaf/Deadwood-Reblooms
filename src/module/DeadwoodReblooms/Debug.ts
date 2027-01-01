import type { MaplebirchCore } from '@scml-dol-maplebirch/types';

type DebugGroup = {
  title: [english: string, chinese: string];
  panel?: string;
  journal: string;
  routes: Record<string, [passage: string, time: number]>;
  folds: { title: [string, string]; start: number; end: number }[];
  tests: [english: string, chinese: string, widget: string][];
};

const tab = 'deadwood-reblooms-debug';
const companionScenes = /^Deadwood Reblooms (?:Blood Companion|Vampire (?:Request|Walk|Hunt|Quarry|Pursuit|Skirmish|Grounds|Farmhouse))$/;

export default class Debug {
  public static readonly groups = new Map<string, DebugGroup>();
  private static active: string;
  private static scene?: { module: string; passages: RegExp; restore?: () => void; preview: number };

  public static partners(primary = 'None', secondary = 'None', tertiary = 'None'): void {
    Object.assign(V.loveInterest, { primary, secondary, tertiary });
    if (secondary !== 'None') {
      const level = tertiary === 'None' ? 2 : 3;
      V.awareness = Math.max(V.awareness, (level + 1) * 100);
      V.awarelevel = Math.max(V.awarelevel, level);
    }
    if (V.MoreLoveInterestsAndNPCAvatars) V.MoreLoveInterestsAndNPCAvatars.extra = [];
  }

  public static start(module: string, passages: RegExp, restore?: () => void): void {
    this.scene = { module, passages, restore, preview: Date.now() };
  }

  public static isolate(module: string, passages: RegExp, keys?: string[], names: string[] = [], cleanup?: () => void): void {
    // 跨日、跨周会改动原版各处进度，保留当前页和调试菜单，退出时还原其余变量。
    const scope = () => keys ?? Object.keys(V).filter(key => !key.startsWith('debug') && !['passage', 'passagePrev', 'options', 'saveDetails'].includes(key));
    const date = new DateTime(Time.date);
    const before = clone(
      Object.fromEntries(
        scope()
          .filter(key => Object.hasOwn(V, key))
          .map(key => [key, V[key]])
      )
    );
    const people = names.map(name => [name, clone(C.npc[name])] as const);
    // 从开局菜单直接测试会跳过卧室的 deskText，警局搜身需要这两项。
    if (!keys) V.studyBooks ??= { rented: 'none', stolen: 'none' };
    // 农场、同住和恋人预览共用供血与狩猎场景，完整快照应在离场后再还原。
    if (!keys) passages = new RegExp(`${passages.source}|${companionScenes.source}`, passages.flags);
    this.start(module, passages, () => {
      cleanup?.();
      for (const key of scope()) if (!Object.hasOwn(before, key)) delete V[key];
      Object.assign(V, before);
      for (const [name, npc] of people) Object.assign(C.npc[name], npc);
      Time.setDate(date);
      maplebirch.SugarCube.Wikifier.wikifyEval('<<run updateMoment()>>');
    });
  }

  // 预览换季只重建原版天气和雾，跳过 timeTravel 的房租、行情和收成结算。
  public static date(date: DateTime): void {
    Time.setDate(date);
    V.weatherObj.keypointsArr = [];
    V.weatherObj.fogKeypoints = [];
    Weather.WeatherGeneration.generate(date);
    Weather.FogGeneration.generateFogKeypoints(V.weatherObj.keypointsArr);
    Weather.set('clear', true, 180);
    Weather.Temperature.updateTemperature(date);
  }

  public static skyscraper(): void {
    Object.assign(V, { avery_tower: { intro: 1, stage: 3, progress: 100, effects: [] }, avery_fate: '', fake_artefact: false, silenceNotifications: true, willpower: V.willpowermax });
    maplebirch.SugarCube.Wikifier.wikifyEval("<<initnpc 'Gwylan'>><<endevent>><<npc 'Avery'>><<npc 'Remy' 2>><<npc 'Harper' 3>><<npc 'Quinn' 4>><<generate5>><<generate6>><<person1>>");
  }

  public static stop(): void {
    this.scene?.restore?.();
    this.scene = undefined;
  }

  public static allows(passage: string): boolean {
    return !this.scene || this.scene.passages.test(passage);
  }

  public static testing(module: string): boolean {
    return !!V.debug && this.scene?.module === module;
  }

  // 只在同步绘制日志时借用示例数据。关窗、切换页面和保存都不依赖清理回调。
  public static journal(module: string, sample: Record<string, unknown>, prepare?: () => void): void {
    if (!V.debug) return;
    const panel = this.preview('deadwood-reblooms-debug-journal', '52rem');
    if (!panel) return;
    const keys = Object.keys(sample);
    const before = Object.fromEntries(keys.filter(key => Object.hasOwn(V, key)).map(key => [key, V[key]]));
    try {
      Object.assign(V, sample);
      prepare?.();
      panel.wiki(this.groups.get(module)!.journal);
    } finally {
      for (const key of keys) if (!Object.hasOwn(before, key)) delete V[key];
      Object.assign(V, before);
    }
  }

  public static preview(key: string, width: string, stop?: () => void): JQuery | undefined {
    maplebirch.tool.overlay.replace(key, { title: true, width });
    if (T.currentOverlay !== key) return;

    const menu = $('#debugOverlay:not(.hidden)').addClass('hidden');
    const panel = $('#' + key);
    const close = () => {
      $(document).off(':oncloseoverlay :passageinit', close);
      stop?.();
      panel.remove();
      menu.removeClass('hidden');
    };
    $(document).on(':oncloseoverlay :passageinit', close);
    return panel;
  }

  public static init(maplebirch: MaplebirchCore, modules: string[]): void {
    // 测试范围只跟随当前场景，不写进存档。
    maplebirch.on(':passagestart', passage => {
      if (this.scene && (!V.debug || !this.allows(passage.title))) this.stop();
    });
    // 同一预览中存读档仍能还原现场。载入其他存档时丢弃快照。
    maplebirch.on(':onSave', ({ saveObj }) => {
      if (this.scene?.restore) saveObj.deadwood_reblooms_preview = this.scene.preview;
    });
    maplebirch.on(':onLoad', ({ saveObj }) => {
      if (this.scene?.preview !== saveObj.deadwood_reblooms_preview) this.scene = undefined;
    });
    maplebirch.tool.macro.before('debug', () => {
      const cache = setup.debugMenu.cacheDebugDiv;
      const html = cache.debugOverlay;
      if (V.debug && Debug.groups.size && html && (!Debug.active || !html.includes(`id="${tab}Button"`) || !html.includes(`id="${tab}"`))) delete cache.debugOverlay;
    });
    maplebirch.tool.macro.after('debugGenerateDivs', function () {
      if (this.args[0] !== 'Favourites') return;
      for (const [index, item] of (V.debug_favourite ?? []).entries()) {
        const action = item.widgets[0];
        if (typeof action !== 'string' || !action.startsWith('<<if $debug and maplebirch.get("')) continue;
        const module = action.split('"')[1];
        if (modules.includes(module) && !setup.debugMenu.eventList[`${tab}-${module}`]?.some(test => test.widgets[0] === action)) {
          this.output.querySelector(`#Favourites-${index}`)?.setAttribute('hidden', '');
        }
      }
    });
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
      // 原版在 debugContents 内排队缓存面板。先让收藏按钮入队，翻页后仍可操作。
      const panel = $('<div>').wiki('<<deadwood-reblooms-debug-panel>>').find(`#${tab}`);
      next();
      const menu = $(this.output);
      menu.find('#debugEventsButton').parent().after($('<li>').wiki('<<deadwood-reblooms-debug-tab>>'));
      menu.find('.overlayMenu ul').addClass('flex-wrap').children('li').addClass('d-flex');
      menu.append(panel);
      panel.find('section a').text(index => labels[index]);
      for (const [name, group] of Debug.groups) {
        for (const { title, start, end } of group.folds) {
          const list = $('<details>').append($('<summary class="gold">').text(lanSwitch(title)));
          const row = (index: number) => panel.find(`#${tab}-${name}-${index}`);
          row(start).before(list);
          for (let i = start; i < end; i++) list.append(row(i));
        }
      }
      Debug.filter(panel[0]);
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
        const row = group.querySelector<HTMLElement>(`#${group.id}-${index}`)!;
        row.hidden = !item.link[0].toLowerCase().includes(query);
        row.querySelector('.heart')?.classList.toggle('liked', favourites.has(item.widgets[0]));
        visible ||= !row.hidden;
      }
      for (const fold of group.querySelectorAll('details')) {
        fold.hidden = !fold.querySelector('div:not([hidden])');
        if (query && !fold.hidden) fold.open = true;
      }
      group.hidden = query ? !visible : group.dataset.module !== Debug.active;
      found ||= !group.hidden;
    }
    panel.querySelector<HTMLElement>('small')!.hidden = found;
  }

  private static bind(maplebirch: MaplebirchCore): void {
    // 原版缓存会重建整个面板，outerHTML 不保留滚动位置。
    let scroll = 0;
    $(document).on(':passageinit.deadwood-reblooms-debug', () => {
      scroll = V.debugMenu?.[0] && V.debugMenu[1] === tab ? ($('#debugOverlay').scrollTop() ?? 0) : 0;
    });
    const patch = window.patchDebugMenu;
    window.patchDebugMenu = () => {
      patch();
      // 原版从 HTML 缓存恢复菜单后，按当前场景重新绑定步进器。
      for (const { panel } of Debug.groups.values()) {
        if (panel) $(`#${tab}-${panel}`).empty().wiki(`<<${tab}-${panel}>>`);
      }
      if (scroll && V.debugMenu[1] === tab) $('#debugOverlay').scrollTop(scroll);
      const info = document.getElementById('MainDebugInfo');
      if (info && V.danger == null) info.innerHTML = info.innerHTML.replace(/<br>[^<]*(?:undefined|null)(?=<br>)/, '');
    };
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
