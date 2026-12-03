# 存档迁移

3.x 读取 2.x 存档时，根据枯木逢春的旧变量识别需要转换的数据。恋人进度归入 `V.Romance`，其中雷米的进度保存在 `V.Romance.remy`。果园归入 `V.Countryside`，心智和药物归入 `V.Resolve`，属性突破归入 `V.Breakthroughs`。金融和罗宾的旧账按存档当时的记录转换。

读档或刷新恢复会话时，逐个检查历史节点。识别出 2.x 数据后，先迁移旧字段，再为已启用模块补齐缺项，让玩家回退到该节点时也能继续游玩。已有目标值优先。冻结快照只转换其中实际保存的旧字段。见 [V2.ts](V2.ts)。

3.x 新档由各模块正常初始化。游玩中途开启模块时，下次读档或刷新会为已有游戏历史补上该模块缺少的存档根。见 [Module.ts](../modules/Module.ts)。

从 3.0.0 读档时，当日互动和赌场连胜次数移入 `V.DeadwoodReblooms.daily`。原版送礼记录保存在原处。见 [Daily.ts](Daily.ts)。

## Save migration

When 3.x loads a 2.x save, it recognises the mod’s old variables. Relationship progress moves to `V.Romance`, including Remy’s progress in `V.Romance.remy`. The orchard moves to `V.Countryside`, mental state and medicine to `V.Resolve`, and attribute breakthroughs to `V.Breakthroughs`. Finance and Robin’s former shop accounts use the figures recorded in the save.

On load or session restore, each history moment is checked for 2.x data. Its old fields are migrated first. Enabled modules then fill in missing defaults so the player can rewind to that moment and continue. Existing destination values take precedence. Frozen snapshots are updated only for legacy fields they contain. See [V2.ts](V2.ts).

New 3.x games use the ordinary module defaults. When a module is enabled partway through a game, loading or refreshing initialises its missing save data in earlier playable moments. See [Module.ts](../modules/Module.ts).

Loading a 3.0.0 save moves that day’s interactions and casino streaks into `V.DeadwoodReblooms.daily`. The base game keeps its own gift records. See [Daily.ts](Daily.ts).
