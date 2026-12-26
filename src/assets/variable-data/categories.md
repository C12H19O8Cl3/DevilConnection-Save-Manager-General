这是一个存档编辑器的数据，设计时希望面向新手，提供tag搜索（业务层对tag做“汉化”）。

category 已经回答了"这是什么"，如果 tag 只是再抄一遍 category，它对搜索几乎没有增量价值。真正能让新手搜到东西的 tag，应该回答另外两个问题：**"我为什么要找它"** 和 **"我能不能动它"**。

---

## 一、设计原则：一维一职责

| 维度 | 回答的问题 | 由谁承载 |
|---|---|---|
| 是什么 | 变量属于哪个系统 | **category**（已有，别塞进 tag） |
| 为什么搜 | 玩家的意图/目的 | **tag（新增，重点）** |
| 能不能改 | 安全边界、是否会被覆盖 | **tag（新增，重点）** |
| 改了留多久 | 生命周期/持久化 | **tag（新增，强烈建议）** |

现在的 `unimportant`、`uncertain` 其实属于"能不能改"这一维，但只有 2 个，粒度太粗。把它们并进一个命名空间体系里，tag 数量自然就够用，而且是有序的够用，不是乱堆。

---

## 二、推荐的命名空间 tag（冒号分层，业务层好切分好翻译）

### 1. 编辑安全维 `edit:`（新手最需要，防止改坏档）
- `edit:safe` — 相对安全地切换（纯开关、剧情标记）
- `edit:unsafe` — 改动可能导致异常/闪退（对应你 riskLevel 的 high/critical）
- `edit:save-danger` — 会导致**删档/存档损坏**（狂信徒线专属，最高级警告）
- `edit:derived` — 由其他变量推导、会被覆盖，改了没用（如 `stickerCount`、`allCharactersOpen`）
- `edit:unknown` — 用途未知（替换你现在的 `uncertain`）
- `edit:action` — 本质是"触发动作"而非"设置项"（如 `resetToLoop1`，点了就执行回一周目）

> 建议：把现有 `riskLevel` 映射成 `edit:` tag，这样搜索"能安全改的"和 category 解耦，前端还能单独做红色警示样式。

### 2. 玩家意图维 `purpose:`（面向新手搜索的核心）
这是你最缺的一维。新手不会搜"plotFlag"，他会搜"我想解锁禁忌魔法""我想收集全图鉴""我存档坏了"。
- `purpose:unlock-fanatic` — 与解锁禁忌魔法相关（Lamia_noroi、trauma、NEO、kill 等）
- `purpose:unlock-ending` — 隐藏/真结局相关
- `purpose:complete-collection` — 图鉴 100%（角色/结局/贴纸/画廊/相册/小剧场）
- `purpose:fix-save` — 清理狂信徒状态、修复档
- `purpose:reset-progress` — 回到一周目/重置周回
- `purpose:skip-content` — 跳过教程、已读标记
- `purpose:speedrun` — 速通计时相关

### 3. 生命周期维 `scope:`（极易踩坑，强烈建议加）
你数据里 `collectedCharacters` 和 `characters`、`loopCount` 和 `totalLoopCount` 的注释反复强调"回到最初的轮回是否重置"——这正是新手最困惑的点，必须能搜。
- `scope:permanent` — 跨周目/回一周目都不重置（收藏室类）
- `scope:run` — 本次通关内有效，回一周目会重置
- `scope:temp` — 临时/缓存/运行时值（timerStart、loopRecord、stickerCount）

### 4. 内容主题维 `content:`（细粒度主题，补充 category 的粗分类）
category 太粗（`collection` 一把梭），`content:` 做细分，方便精准搜：
- `content:character` / `content:ending` / `content:fanatic` / `content:sticker` / `content:gallery` / `content:album` / `content:omake` / `content:neovalue` / `content:loop` / `content:kill` / `content:tutorial`

### 5. 状态维 `state:`（可选，标记变量当前语义）
- `state:triggered` — 已触发过的单次标记（多数 number-switch）
- `state:counter` — 计数类（number，可累加）

---

## 三、打标示例（让方案落地）

| 变量 | category | 建议 tags |
|---|---|---|
| `kill` | kill | `edit:save-danger` `goal:fix-save` `scope:permanent` `content:kill` |
| `killed` | kill | `edit:unsafe` `goal:unlock-fanatic` `scope:permanent` `content:kill` `state:counter` |
| `Lamia_noroi` | kill | `edit:safe` `goal:unlock-fanatic` `scope:permanent` `content:fanatic` `state:triggered` |
| `trauma` | kill | `edit:safe` `goal:unlock-fanatic` `content:fanatic` `state:triggered` |
| `stickerCount` | collection | `edit:derived` `scope:temp` `content:sticker` `state:counter` |
| `allCharactersOpen` | collection | `edit:derived` `scope:run` `content:character` |
| `collectedCharacters` | collection | `edit:unsafe` `scope:permanent` `content:character` `goal:complete-gallery` |
| `characters` | collection | `edit:unsafe` `scope:run` `content:character` |
| `loopCount` | loop | `edit:unsafe` `scope:run` `content:loop` |
| `totalLoopCount` | loop | `edit:caution` `scope:permanent` `content:loop` |
| `resetToLoop1` | loop | `edit:action` `goal:reset-progress` `content:loop` |
| `timerStart` | loop | `edit:unknown` `scope:temp` `goal:speedrun` |
| `NEO` | loop | `edit:unsafe` `goal:unlock-fanatic` `scope:permanent` `content:neovalue` `state:counter` |

可以看到：加了这四维后，新手搜"解锁魔法""改了会不会没""会不会删档""回一周目还在不在"都能命中，而 category 保持干净。


Ran terminal command: @'
const fs=require('fs');const d=JSON.parse(fs.readFileSync('G:/DevilConnectionWeb/sf-f/f.json','utf8'));const c={};for(const v of Object.values(d))c[v.category]=(c[v.category]||0)+1;console.log(JSON.stringify(c,null,2));
'@ | node -

目前 `f.json` 使用了 10 种 `category`：

| 类别 | 数量 | 用途 |
|---|---:|---|
| `player` | 9 | 玩家身份与个人设定 |
| `character` | 24 | 角色、连结状态及角色互动 |
| `loop` | 7 | 周目、天数与前一周目信息 |
| `numerical` | 28 | MP、邪眼探查和判定机制；不只是“数值类型”的变量 |
| `photo` | 7 | 相机、拍照姿势及照片相关状态 |
| `tutorial` | 3 | 教程流程和教程完成状态 |
| `kill` | 3 | **狂信徒路线**相关变量，不表示一般的杀戮 |
| `collection` | 5 | 结局收集与收集完成状态 |
| `plotFlag` | 51 | 剧情分支、角色事件等标记 |
| `system` | 29 | 存档、界面、音频及其他系统状态 |

其中 `plotFlag` 用于容纳不适合归入其他专门类别的剧情标记。