# 存档变量标签手册（新手搜索向）

本手册对应编辑器的两份变量表：

- [sf.json](./sf.json)：65 个系统变量（全局、跨存档）。
- [f.json](./f.json)：167 个存档变量（跟随单个魔法书存档）。

`category` 只回答“这是什么系统”；`tags` 回答新手真正会搜的问题：**我想做什么、能不能改、改了还有没有、涉及什么主题**。目前每个变量至少有一个 `edit:`、一个 `scope:`、一个 `content:`，按用途和语义再附加 `purpose:`、`state:`。

---

## 一、按目的直接搜

| 我想…… | 优先搜这些标签 | 说明 |
|---|---|---|
| 修复坏档、退出狂信徒线 | `purpose:fix-save`、`edit:save-danger` | 核心是 `sf.kill`；`sf.killed`、`sf.killWarning` 是残留标记，`f.stopSave` 是狂信分支里的禁止存档开关 |
| 解锁禁忌魔法、了解狂信徒线条件 | `purpose:unlock-fanatic` | 常见变量：`sf.Lamia_noroi`、`sf.trauma`、`sf.NEO`、`sf.kill`；标签表示相关，不代表每个都必须改 |
| 解锁隐藏/真结局、走特定结局分支 | `purpose:unlock-ending` | 如 `sf.trueCount`、`f.bel_name`、`f.koukai_kidoku`、`f.wedding_kidoku`、`f.end_complete` |
| 图鉴、画廊、贴纸、相册、小剧场全收集 | `purpose:complete-collection` | 收藏室列表见 `sf.collectedCharacters`、`sf.collectedEndings`、`sf.gallery`、`sf.sticker`、`sf.omakes`、`sf.ngScene` 等 |
| 重置周目、自动回退标记 | `purpose:reset-progress` | 只有 `sf.resetToLoop1`、`sf.resetFromChapter4` 两个**记录标记**；它们不会执行重置，详见第五节 |
| 跳过教程、管理已读/已播记录 | `purpose:skip-content` | 如 `f.tutorial_finished`、`sf.record`、`sf.loadAutoSaveTutorial`、`f.kupya_1` |
| 速通计时 | `purpose:speedrun` | `sf.timerStart` |
| 改玩家名字/性别/双性设定 | `purpose:change-player` | `f.name`、`f.seibetu`、`f.hutanari`；`sf.epilogueName` 只影响后日谈开场名称 |
| 改周目、天数、章节进度 | `purpose:change-progress` | 如 `f.currentLoop`、`f.day`、`f.subtitle`、`f.day_epilogue`、`sf.loopCount` |
| 换当前连结对象、解锁可召唤/已完成角色 | `purpose:edit-characters` | `f.chara`、`f.finished`、`f.currentCharacters`、`f.choosable`；列表类建议先备份 |
| 改魔力 MP、灵气与判定 | `purpose:adjust-mp` | 如 `f.mp`、`f.mp_max`、`f.point`、`f.judge`、`f.neoCount` |
| 开相机、解除拍照姿势/德比伦出镜限制 | `purpose:use-camera` | `f.cameraEnable`、`f.photoPose`、`f.photoDeviPose`、`f.photoNonFixedPose` |
| 改音量、画面、文本速度、和谐/UI 开关 | `purpose:configure-game` | 系统配置类 `sf._system_config_*`、`sf._config_ch_speed`、`sf.fullscreen`、`sf.censorship` 等 |
| 管理自动存档、存档开关、存档页状态 | `purpose:manage-save` | `f.autoSave`、`f.stopSave`、`sf.saveListNo`、`sf.currentSaveNo` |

> `purpose:` 是“相关目的”而不是“必须修改的清单”。例如 `purpose:unlock-fanatic` 下既有真正的解锁条件，也有路线记录和辅助标记；先看 `edit:` 和变量说明再决定。

也可以反向搜编辑安全性：

| 想问 | 搜 | 典型例子 |
|---|---|---|
| 哪些改动相对安全？ | `edit:safe` | `f.name`、`f.seibetu`、`f.kubi`、`f.tuno` |
| 哪些需要看条件、可能影响流程？ | `edit:caution` | `sf.resetToLoop1`、`f.cameraEnable`、`f.BBB_kidoku` |
| 哪些高概率改坏进度？ | `edit:unsafe` | `f.finished`、`f.subtitle`、`sf.Lamia_noroi`、`f.stopSave` |
| 哪个可能删档/坏档？ | `edit:save-danger` | 仅 `sf.kill` |
| 哪些改了也会被游戏覆盖？ | `edit:derived` | `sf.stickerCount`、`f.past_name`、`f.currentCharacters`、`f.charaFile`、计时器/导航缓存 |
| 哪些实在不建议碰？ | `edit:unknown` | `f.kupya_daten`、`f.futanari`、`f.zyagan_done`、`sf.hensuu`、两份 `_tap_effect` 中语义未证实的那份 |

---

## 二、标签词表（受控词表）

变量标签按 `edit → purpose → scope → content → state` 排列；同一命名空间可并列多个，但 `edit:` 与 `scope:` 每个变量恰有一个。

### 1. 编辑安全 `edit:`（能不能改）

| 标签 | 含义 |
|---|---|
| `edit:safe` | 风险较低：显示文字、个人设定、普通互动计数或独立小标记；仍建议备份 |
| `edit:caution` | 可改但需看当前进度：通常影响路线判断、相机/结局提示、剧情分支或会被后续剧情重新赋值 |
| `edit:unsafe` | 高风险：进度数组、关键流程/角色对象、禁存档开关、狂信徒/禁忌相关状态；可能导致卡关、异常或闪退 |
| `edit:save-danger` | 最高级警告：可能造成存档损坏或被游戏清除；目前只有 `sf.kill` |
| `edit:derived` | 游戏自动生成、重算或频繁覆写的值；手动改通常不生效、只短暂生效或会被覆盖。它优先于风险等级：即使旧字段 `riskLevel` 很高，只要属于自动缓存/运行时状态也归到这一类 |
| `edit:unknown` | 用途尚未证实、只在调试脚本出现，或当前版本找不到有效读取；不要把它当设置项 |

不使用 `edit:action`：当前变量表里没有“改了就立即执行某个动作”的字段。`sf.resetToLoop1` 只是重置发生后留下的记录，不是触发器。

### 2. 生命周期 `scope:`（改了留多久）

| 标签 | 含义 |
|---|---|
| `scope:permanent` | 长期/全局状态：正常通关进入下一周目后仍会延续，或属于收藏、设置、跨周目记忆；`f` 中带此标签的值会通过 `sf.memory` 带到下一轮 |
| `scope:run` | 本次周目/本次存档阶段有效：进入下一周目或返回一周目后会被重建、重置或失去意义 |
| `scope:temp` | 临时状态：场景/界面/本次连结内使用，自动重置或被反复覆盖，如 `sf.timerStart`、`f.correctAura`、`f.kansou1`、`f.timerId` |

**注意 `permanent` 不是“永远删不掉”。** 设置页的【回到最初的轮回】执行的是白名单保留（见 `data/others/delete_all_data.js`），会额外清掉一些标记。该操作只保留：

- 设置：`sf._system_config_bgm_volume`、`sf._system_config_se_volume`、`sf._system_config_movie_volume`、`sf._config_ch_speed`、`sf.fullscreen`、`sf.lightMode`、`sf.censorship`、`sf.showMessage2`
- 收藏：`sf.collectedCharacters`、`sf.collectedEndings`、`sf.wholeTotalMP`、`sf.sticker`、`sf.totalLoopCount`（先吸收 `sf.loopCount`）、`sf.gallery`、`sf.ngScene`、`sf.albumPageNo`、`sf.albumEnable`、`sf.omakes`、`sf.judgeCounts`
- 长期记录：`sf.NEO`、`sf.trueCount`、`sf.epilogue`、`sf.epilogueName`、`sf.trueEndAfterEpilogue`、`sf.killWarning`、`sf.resetToLoop1`

`sf.kill`、`sf.allCharactersOpen`、`sf.secretEndOpen`、`sf.loadAutoSaveTutorial` 等不在白名单内；`f` 存档变量会整份重建。需要确认“回一周目还在不在”时，以这份白名单和变量的 `scope:` 一起判断。

### 3. 玩家目的 `purpose:`（为什么找它）

| 标签 | 面向新手的问题 |
|---|---|
| `purpose:fix-save` | 存档异常、想清理狂信徒残留/恢复普通流程 |
| `purpose:unlock-fanatic` | 进入狂信徒线、解锁禁忌魔法及了解相关条件 |
| `purpose:unlock-ending` | 解锁特定/隐藏/真结局，切换结局路线 |
| `purpose:complete-collection` | 角色、结局、贴纸、画廊、相册、番外、小剧场等收集 |
| `purpose:reset-progress` | 回到一周目/自动回退相关记录 |
| `purpose:skip-content` | 跳过或重置教程、已读、已播提示 |
| `purpose:speedrun` | 速通计时 |
| `purpose:change-player` | 玩家名、性别、双性、后日谈显示名 |
| `purpose:change-progress` | 周目数、天数、后日谈天数、周目标识、上一结局 |
| `purpose:edit-characters` | 当前连结对象、可召唤/可选角色、已完成角色列表 |
| `purpose:adjust-mp` | MP 资源、灵气正确率、判定结果与最终战 MP |
| `purpose:use-camera` | 相机可用性、拍照姿势、德比伦出镜开关 |
| `purpose:configure-game` | 音量、文本速度、全屏、轻量模式、和谐模式、消息层显示 |
| `purpose:manage-save` | 自动存档/禁止存档开关、存档页与当前存档编号 |

### 4. 内容主题 `content:`（细化主题）

`content:` 不重复 category，而是在跨类别搜索时补足主题：

| 标签 | 对应主题 |
|---|---|
| `content:player` | 玩家姓名、性别、身份、输入内容 |
| `content:character` | 具体角色、角色路线、可召唤/连结/互动状态 |
| `content:interaction` | 摸角/摸头/摸耳等互动计数、库皮娅聊天、提示索引 |
| `content:mp` | MP/魔力、情感灵气计数、魔笛、MP 条与最终战 |
| `content:judgment` | 邪眼/魔眼探查、判定、边框、锁定目标 |
| `content:photo` | 相机、拍照姿势、照片 ID |
| `content:loop` | 周目、天数、循环次数、后日谈进度、跨周目记忆 |
| `content:ending` | 结局编号、真结局/后日谈、结局分支与结局界面 |
| `content:fanatic` | 狂信徒线、禁忌魔法条件、诅咒/创伤/邪念 |
| `content:kill` | 狂信徒“杀害”路线、杀害相关开关、狂信分支残留 |
| `content:neovalue` | NEO 值及其专属标记 |
| `content:tutorial` | 教程角色、教程完成与自动存档教程 |
| `content:sticker` | 贴纸编辑与贴纸收集 |
| `content:gallery` | 画廊、CG/回想开放表、隐藏结局图鉴类别 |
| `content:album` | 相册解锁与页码 |
| `content:omake` | 番外、小剧场、结局小剧场 |
| `content:save` | 存档页、存档编号、自动/禁止存档 |
| `content:settings` | 系统偏好设置 |
| `content:audio` | 音量、WAAPI 音频句柄/缓存、结局音效 |
| `content:ui` | 消息层、菜单/按钮、页面导航、图片参数、界面缓存 |
| `content:runtime` | 引擎/插件内部运行时对象、临时句柄、缓存、初始化快照 |
| `content:read` | 已读/访问记录 |
| `content:speedrun` | 速通计时 |
| `content:unknown` | 主题本身尚不明确或为残留字段 |

### 5. 状态语义 `state:`（这个值像什么）

| 标签 | 含义 | 例子 |
|---|---|---|
| `state:triggered` | 是否已经发生/已触发的开关（多为 0/1 或布尔） | `sf.albumEnable`、`f.tutorial_finished`、`f.kubi` |
| `state:counter` | 累加或进度计数 | `sf.NEO`、`f.zyagan_count`、`f.kupya_owari` |
| `state:selector` | 多选一编号/模式选择，不是单纯开关 | `f.seibetu`、`f.ruby`、`f.kupya_3`、`f.judge` |

普通数值、字符串、数组、字典若没有“开关/计数/选项”的明确语义，就不强行贴 `state:`。

---

## 三、实际搜索组合示例

- 想退出狂信徒线：搜 `purpose:fix-save`，优先看唯一带 `edit:save-danger` 的 `sf.kill`；把 `sf.killed`、`sf.killWarning` 当作收尾残留而非开关本身。
- 想解锁禁忌魔法：搜 `purpose:unlock-fanatic`，同时关注 `sf.Lamia_noroi`、`sf.trauma`、`sf.NEO` 各自的说明与旧 `riskLevel`。
- 想把图鉴刷满：搜 `purpose:complete-collection`，再按 `content:character` / `content:ending` / `content:gallery` / `content:omake` 缩小范围。
- 想改名字但怕坏档：搜 `purpose:change-player` + `edit:safe`，命中的 `f.name`、`f.seibetu`、`f.hutanari` 比硬改 `f.subtitle` 安全得多。
- 想找自动缓存别乱改：搜 `edit:derived`，或叠加 `scope:temp`。
- 想确认改了下一周目还在不在：看 `scope:permanent`，但要避开 `scope:run`（普通新周目/返回会重置）与 `scope:temp`；返回一周目时再看本手册第二节的白名单。

---

## 四、category 与 tag 的分工

- `category` 保持粗粒度系统归属（例如 `plotFlag`、`collection`、`system`），由页面分组使用；它不负责回答“我想做什么”。完整分组见 [2.md](./2.md)。
- `tags` 专门做跨类别检索。例如 `sf.epilogueName` 属于剧情标记类，但新手可通过 `purpose:change-player`、`content:player` 找到它；`f.kubi` 的 `category` 仍是角色互动组，但 `content:character` + `state:triggered` 表明它其实是嘎库分支标记。
- 不要为了“多几个标签”把 category 名抄成 `content:`；新增标签前先确认它属于上述哪一个受控词表。

---

## 五、容易踩坑的变量（已对照脚本修正）

以下结论都直接来自随包游戏脚本；同名旧字段或旧说明如果与此冲突，以这些证据为准：

| 变量 | 结论与证据 |
|---|---|
| `sf.kill` | 是否进入狂信徒线；`mp_kill.ks` 会递增，`config.ks` 在 `sf.kill>0` 时阻止普通重置，`delete_all_data.js` 不保留它。唯一 `edit:save-danger` |
| `sf.killed` | 不是“完成次数”。`scenario_Peter.ks:1372` 只在红 NEO 结局设为 `1`，全工程没有累加；`config.ks:277/283` 与 `backlog/backlog.js:245` 只改显示风格 |
| `sf.epilogueName` | 并非未知用途：`Chapter4_trueEND2.ks:1009` 保存玩家名，`Devil_Chapter1.ks:5` 在后日谈覆盖 `f.name` |
| `sf.loopRecorded` | 不是普通临时缓存：`Chapter4_trueEND2.ks:899-908` 在非首次通关、且循环次数达到 10 后首次播放特殊 NEO 结语时置 `1` |
| `sf.resetToLoop1` | 只是 `delete_all_data.js` 留下的一次性标记，`Chapter4_trueEND2.ks:928` 用它选台词；改成 `1` 不会触发重置 |
| `sf.allCharactersOpen` | 不是实时推导的派生缓存：`scenario_muumuu.ks:1442` 在剧情完成后设 `1`，`collection.js:589-610` 用它计算图鉴统计；返回一周目不保留 |
| `sf.cg_id` / `sf.cg_view` / `sf.replay_id` / `sf.replay_view` | 是 Tyrano 引擎预留的 CG/回想字典（`builder.ks`、`tyrano.ks`），当前剧本未调用对应宏；真正画册/番外/小剧场收集用 `sf.gallery`、`sf.ngScene`、`sf.omakes` |
| `f.kubi` | 不是摸头计数：`scenario_Gaku.ks:5` 置 `0`，选“按下脖子上的按钮”后于同文件 `:186` 置 `1`；`gekizyou_END20.ks:58` 用它切换剧场台词 |
| `f.seibetu` | 不是“0 为雌性”：`scene1.ks:807-836` 中雄性写 `1`、雌性写 `2`；双性时 `f.hutanari=1` 且 `f.seibetu=2` |
| `f.correctAura` | 类型是列表而非数字：`kyushu.ks:33,85` 清空为 `[]`，`aura_point.js:12-19` 写入正确位置标记并统计为 `f.point` |
| `f.fue` | 不是使用次数：`syoukan_init.ks:37` 每次召唤重置 `0`，`syoukan.ks:769-776` 使用后设 `1`，之后再吹无效 |
| `f.kansou1/2/3` | 不是次数：`syoukan_init.ks:29-31` 每次召唤重置为 `0`，各角色剧情只在触发反应时设为 `1` 并据此切换台词；次数看 `f.zyagan_count` |
| `f.zeroPoint` | 不是“本周目”累计：`syoukan_init.ks:15` 在每完成 3 名角色（进入下一天）时清零，`mp_0.ks:3` 在出现三团全浑浊时自增 |
| `f.neodebi_nade` | 记录本次流程摸过 NEO 德比伦的头（`Chapter4_2kuitomeru.ks:806,881`），`kupya.ks:562` 在同轮回忆中使用；并非上一周目记录 |

---

## 六、维护约定

1. 新变量先看“定义/初始化 → 赋值 → 读取/条件”，再决定标签；不要只按变量名或旧 `riskLevel` 猜。
2. `edit:safe/caution/unsafe/save-danger` 主要沿用并细化原 `riskLevel`；`derived`、`unknown` 是语义优先的例外，因此可能出现“原 riskLevel 为 high，但标签是 derived/unknown”的情况，这是为了提醒别白改。
3. 标签取值必须来自本手册的受控词表；不用 `goal:`（统一用 `purpose:`），不再新增 `edit:action`。
4. 改完后至少校验：两份 JSON 可解析、每个变量非空标签、每个变量恰有一个 `edit:` 和一个 `scope:`、所有命名空间取值都在词表中；再运行 `npm run build`。
5. 面向玩家的简化版在 `src/assets/documents/search-guide.md`，文档列表为同目录的 `list.json`。应用运行时直接从 GitHub `main` 分支读取列表和正文，推送文档后无需重新构建或部署；新增公开文档时记得同时把条目加入 `list.json`。