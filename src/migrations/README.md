# 存档迁移

3.x 读取 2.x 存档时，根据枯木逢春的旧变量识别需要转换的数据。四位恋人的进度归入 `V.Romance`，果园和雷米归入 `V.Countryside`，心智和药物归入 `V.Resolve`，属性突破归入 `V.Breakthroughs`。金融和罗宾的旧账按存档当时的记录转换。

入口是 [V2.ts](V2.ts)。读档和刷新恢复会话时，逐个检查各历史节点和冻结快照里的变量。只有发现旧字段才创建目标，混合存档里已有的目标值优先。新档按各模块的常规默认值初始化。

## Save migration

When 3.x loads a 2.x save, it recognises the mod’s old variables. Relationship progress moves to `V.Romance`, the orchard and Remy to `V.Countryside`, mental state and medicine to `V.Resolve`, and attribute breakthroughs to `V.Breakthroughs`. Finance and Robin’s former shop accounts use the figures recorded in the save.

[V2.ts](V2.ts) checks each history moment’s variables and frozen snapshots on load and session restore. A destination is created only when the corresponding legacy data exists. Existing destination values take precedence. New games use the ordinary module defaults.
