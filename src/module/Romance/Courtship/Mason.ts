const pool = 'deadwood-reblooms:pool';

export default class Mason {
  public preInit(core: typeof maplebirch): void {
    core.npc.add({ nam: 'Mason' }, { important: () => !!this.reserved || !!core.get('Romance')?.courtship.together('Mason') });
    core.tool.addTo(
      'BeforeLinkZone',
      { passage: 'Lake Depths Ice', widget: "deadwood-reblooms-courtship-options 'Mason'" },
      { passage: 'Swimming Lesson Socialise', widget: 'deadwood-reblooms-mason-pool' },
      { passage: 'Mason Walk', widget: 'deadwood-reblooms-mason-spring' }
    );
  }

  public get here(): boolean {
    const mod = maplebirch.get('DeadwoodReblooms')!;
    if (V.passage === 'Lake Depths Ice') {
      // 原版下雪时能看见梅森在水草间潜泳。无雪时只接刚刚发生的救援。
      return (
        !Time.schoolDay &&
        Time.dayState === 'day' &&
        Weather.isFrozen('lake') &&
        Memories.Mason.has('rescuedPcUnderIce') &&
        ((Weather.isSnow && Weather.dayState === 'day') || /^Lake Mason (Reassure|Thank|Angry)$/.test(V.passagePrev)) &&
        mod.link('Lake Shallows Ice')
      );
    }
    if (V.passage !== 'Mason Pond Chat' || !['in', 'beside'].includes(V.phase) || !V.daily.mason.metPcAtLake) return false;
    // 原版聊天耗时半小时，聊到天黑仍算赴约，此时只保留原版送行。
    return Time.dayState === 'dusk' ? mod.link('Mason Pond Chat') : Time.hour === 21 && Time.minute < 30 && mod.link('Mason Walk Refuse');
  }

  // 附和同学的玩笑过几天就算了。亲耳听见你说出池塘的事，只能当面说开。
  public get reserved(): 'tell' | 'laugh' | undefined {
    const event = maplebirch.npc.memory('Mason').recall(pool);
    if (event?.data === 'tell') return 'tell';
    if (event?.data === 'laugh' && event.at >= Time.date.midnight.addDays(-2).timeStamp) return 'laugh';
  }

  public pool(reply: 'laugh' | 'help' | 'tell' | 'clear' | 'sorry'): void {
    maplebirch.npc.memory('Mason').record(pool, reply, reply);
  }
}
