import { contents } from '@/module/Equipment/Carry';
import { isHand, type HandItem } from '@/module/Equipment/Hands';

type StoredItem = { slot: string; [contents]?: (HandItem | null)[] };
type Discard = {
  entries: { item: StoredItem; unpacked?: (HandItem | null)[] }[];
  wardrobe?: ReturnType<typeof window.selectWardrobe>;
  overflow?: Set<HandItem>;
  restored?: boolean;
};

export default class Equipment {
  public static register(core: typeof maplebirch): void {
    const { hands, debug } = core.get('Equipment')!;
    const { macro } = core.tool;
    // 专用包的容量来自 DoLX。枯木的手持包说明会在 shoptraits 末尾追加一行。
    macro.after('shoptraits', function () {
      const bag = this.args[0];
      if (bag.slot !== 'bag' || !bag.type.includes('bookbag')) return;
      const line = this.output.lastElementChild;
      if (!line?.matches('div.teal')) return;
      const slots = setup.pocketBagCapacity[bag.variable] ?? setup.pocketBagCapacity[bag.name] ?? setup.pocketBagCapacityDefault;
      line.textContent = lanSwitch(`Capacity: ${slots} slots`, `容量：${slots} 格`);
    });

    // 记录只活在本次衣柜界面。换柜后仍还给原衣柜，只装回没被取走的原件。
    core.tool.onInit(() => {
      const api = window as typeof window & {
        getWardrobeItemCount(id: string): number;
        discardWardrobeItems(items: StoredItem[]): Discard;
        undoWardrobeDiscard(undo: Discard): void;
      };
      const discard = api.discardWardrobeItems;
      const restore = api.undoWardrobeDiscard;
      api.discardWardrobeItems = items => {
        const wardrobe = window.selectWardrobe();
        const undo = discard(items);
        undo.wardrobe = wardrobe;
        const start = wardrobe.handheld_left.length;
        const room = wardrobe === V.wardrobes.inventory ? Math.max(0, V.wardrobes.inventory.space - api.getWardrobeItemCount('inventory')) : Infinity;
        for (const entry of undo.entries) {
          if (!entry.item[contents]) continue;
          entry.unpacked = entry.item[contents];
          delete entry.item[contents];
          for (const piece of entry.unpacked) {
            if (!piece) continue;
            if (wardrobe.handheld_left.length - start < room) wardrobe.handheld_left.push(piece);
            else (undo.overflow ??= new Set()).add(piece);
          }
        }
        hands.store(start, wardrobe);
        // 一个手持包可能装了多件物品。专用包放不下的原件暂存卧室，撤销时按去向找回。
        if (undo.overflow) {
          const home = V.wardrobe;
          const first = home.handheld_left.length;
          home.handheld_left.push(...undo.overflow);
          hands.store(first, home);
        }
        return undo;
      };
      api.undoWardrobeDiscard = undo => {
        if (undo.restored) return;
        const wardrobe = undo.wardrobe ?? window.selectWardrobe();
        for (const entry of undo.entries) {
          if (!entry.unpacked) continue;
          const items = [];
          for (const [slot, piece] of entry.unpacked.entries()) {
            if (!piece) continue;
            const source = undo.overflow?.has(piece) ? V.wardrobe : wardrobe;
            const index = source.handheld.indexOf(piece);
            if (index < 0) continue;
            while (items.length < slot) items.push(null);
            items.push(source.handheld.splice(index, 1)[0]);
          }
          if (items.length) entry.item[contents] = items;
        }
        if (wardrobe === V.wardrobes.inventory && api.getWardrobeItemCount('inventory') + undo.entries.length > V.wardrobes.inventory.space) undo.wardrobe = V.wardrobe;
        restore(undo);
        undo.restored = true;
      };
    });

    // generalSend 会把附属件一起送入包中。购买按钮和数量滑块都要预留整套的空间。
    macro.before('printbuysendtohandbag', () => {
      const pieces = T.temp_choice.outfitPrimary ?? {};
      T.handbagPieces = 1 + Object.entries(pieces).filter(([slot, name]) => !(slot === 'head' && T.hoodDown) && setup.clothes[slot].some((item: { name: string }) => item.name === name)).length;
    });
    // 诅咒只禁止换装。查询不会取走物品，指定衣柜、归还和销毁仍交给原宏。
    core.tool.inject({
      widgetPassage: {
        'Clothing Shop v2 Widgets': [
          { src: '$worn.bag.type.includes("bookbag")? $wardrobes.inventory.space', to: 'handbagAvailable()? $wardrobes.inventory.space', expected: 1 },
          { srcmatchgroup: /\$wardrobes\.inventory\.space - getWardrobeItemCount\("inventory"\) >= \$buyMultiple/g, to: 'handbagAvailable() and $& * _handbagPieces', expected: 2 },
          {
            src: '$wardrobes.inventory.space - getWardrobeItemCount("inventory") < $buyMultiple',
            to: '!handbagAvailable() || $wardrobes.inventory.space - getWardrobeItemCount("inventory") < $buyMultiple * _handbagPieces',
            expected: 1
          }
        ],
        'Widgets Clothing': [
          {
            srcmatch: /<<set \$_index to \$store\[\$_slot\]\.indexOf\(\$_item\)>>\s*<<if \$worn\[\$_slot\]\.cursed is 1>>/,
            to: '<<set $_index to $store[$_slot].indexOf($_item)>><<if _args[2] is "check">><<set _store_check to 1>><<elseif $worn[$_slot].cursed is 1 and !["wardrobe", "return", "delete"].includes(_args[2]) and !$wardrobes[_args[2]]>>',
            expected: 1
          }
        ]
      }
    });

    // DoLX 还会整套扣押衣物。取回时若专用包槽被锁，将原件送回其衣柜，避免寄存物永远留在场景中。
    macro.wrap('generalStoreon', function (next) {
      const [place, slot, mode] = this.args;
      if (slot === 'bag' && place && !mode && V.worn.bag.cursed) {
        const stored = V.store.bag;
        const index = stored.findIndex((item: { location: string }) => item.location === place);
        if (index < 0) return;
        const item = stored[index];
        if (!item.temp && !setup.wardrobeSkip.includes(item.name)) {
          const wardrobe = window.selectWardrobe(window.clothesReturnLocation(item), 'return') as { bag?: typeof stored };
          if (!Array.isArray(wardrobe.bag)) return next();
          item.location = 0;
          wardrobe.bag.push(item);
        }
        stored.splice(index, 1);
        return;
      }
      if (mode !== 'delete' || !isHand(slot) || T.equipSkip?.[slot]) return next();
      const bag = V.store[slot].find((item: { location: string }) => item.location === place);
      const result = next();
      if (bag && !V.store[slot].includes(bag)) {
        for (const piece of bag[contents] ?? []) if (piece) hands.return(piece);
      }
      return result;
    });

    // 被拘押时保留随身物品，直到 DoLX 解除扣押再开放取放。普通对话不影响枯木自己的快捷栏。
    const dolx = window as typeof window & { pocketLockReason?: (ignoreCompany: boolean) => string };
    for (const name of ['deadwood-reblooms-carry-panel', 'deadwood-reblooms-carry-pick']) {
      core.tool.wrap(name, next => {
        if (!dolx.pocketLockReason?.(true)) return next();
      });
    }

    // DoLX 把普通书包移到了专用槽。调试场景仍需两只可手持的同款包，保留原来的染色、磨损和内容物。
    const prepare = debug.prepare.bind(debug);
    debug.prepare = scene => {
      const models = setup.clothes.handheld;
      if (models.some((item: { name: string }) => item.name === 'backpack') || ['outfits', 'packs', 'forage'].includes(scene)) return prepare(scene);
      if (scene === 'bag') {
        const passage = prepare('packs');
        for (const item of setup.clothes.bag) {
          if (['messenger bag', 'gym bag', 'luggage', 'vintage suitcase'].includes(item.name)) V.wardrobe.bag.push(clone(item));
        }
        return passage;
      }
      const hiking = models.find((item: { name: string }) => item.name === 'hiking backpack');
      const pool = window.baileyConfiscationPool;
      if (scene === 'reclaim') {
        window.baileyConfiscationPool = () => {
          const bundle = pool();
          bundle.clothing = bundle.clothing.filter(item => 'slot' in item && item.slot === 'handheld');
          return bundle;
        };
      }
      setup.clothes.handheld = models.map((item: typeof hiking) => (item === hiking ? { ...item, name: 'backpack' } : item));
      try {
        const passage = prepare(scene);
        const seized = scene === 'reclaim' ? (V.bailey.rent.confiscation?.items ?? []) : [];
        for (const entry of seized) if (entry.slot === 'handheld' && entry.item.index === hiking.index) entry.name = entry.item.name = hiking.name;
        for (const bag of [V.worn.handheld, V.worn.handheld_left, V.carried.handheld, ...V.wardrobe.handheld]) {
          if (bag.index === hiking.index && bag.name === 'backpack') bag.name = hiking.name;
        }
        return passage;
      } finally {
        setup.clothes.handheld = models;
        if (scene === 'reclaim') window.baileyConfiscationPool = pool;
      }
    };
  }
}
