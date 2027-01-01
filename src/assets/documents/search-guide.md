# 变量搜索指南

变量很多，不用背名字。想做什么，就在搜索框里输入对应的“目的标签”。

搜索框有两个地方：「全局系统变量」搜的是整个游戏共用的数据，「单个存档编辑」搜的是某一格魔法书存档，两边要分别搜。

## 我想做什么？

| 目的 | 在搜索框输入 |
|---|---|
| 退出狂信徒线、修复坏档 | `purpose:fix-save` |
| 解锁禁忌魔法、了解狂信徒线条件 | `purpose:unlock-fanatic` |
| 解锁隐藏结局、真结局 | `purpose:unlock-ending` |
| 全收集：结局、角色图鉴、贴纸、画廊、相册、小剧场等 | `purpose:complete-collection` |
| 跳过教程、管理已读/已播记录 | `purpose:skip-content` |
| 改名字、性别、双性 | `purpose:change-player` |
| 改周目、天数、章节进度 | `purpose:change-progress` |
| 换当前连结的角色、调整可选/已完成角色列表 | `purpose:edit-characters` |
| 改魔力（MP）、灵气、判定 | `purpose:adjust-mp` |
| 开相机、解除拍照限制 | `purpose:use-camera` |
| 改音量、文本速度、全屏、和谐模式等 | `purpose:configure-game` |
| 管理自动存档、禁止存档、存档页 | `purpose:manage-save` |
| 查看回到一周目的相关记录 | `purpose:reset-progress` |
| 速通计时 | `purpose:speedrun` |

> 搜到的不一定都要改。例如 `purpose:unlock-fanatic` 里既有关键条件，也有普通剧情记录，先看每个变量的说明。
>
> `purpose:reset-progress` 搜到的是回退记录标记，改它**不会**执行“回到一周目”。

也可以直接输入中文或变量名，例如 `结局`、`音量`、`kupya`，会搜索变量名和说明文字。

## 这个变量能改吗？——`edit:`

| 标签 | 意思 |
|---|---|
| `edit:safe` | 相对安全，比如改称呼、普通小标记 |
| `edit:caution` | 可以改，但可能影响剧情分支，或需要看当前进度 |
| `edit:unsafe` | 高风险，乱改可能卡关、异常或闪退 |
| `edit:save-danger` | 最高警告，可能删档或损坏存档；目前只有 `sf.kill` |
| `edit:derived` | 游戏自动生成或缓存的值，改了通常会被覆盖，不用改 |
| `edit:unknown` | 用途不明或残留字段，不建议动 |

无论标签是什么，**动手前先备份**。

## 改了能保留多久？——`scope:`

| 标签 | 意思 |
|---|---|
| `scope:permanent` | 长期保留，通常进入下一周目后仍在（如收藏、设置） |
| `scope:run` | 只在当前周目或当前存档阶段有效，重置后会变 |
| `scope:temp` | 临时值，本次操作、场景或界面用完就会重置或覆盖 |

注意：`scope:permanent` 也不代表绝对不会被清除；设置里的“回到最初的轮回”只会保留一部分变量，具体看变量说明。

## 想按主题缩小范围？——`content:`

- 人物：`content:character`、`content:player`、`content:interaction`
- 结局与周目：`content:ending`、`content:loop`、`content:neovalue`
- 收集：`content:sticker`、`content:gallery`、`content:album`、`content:omake`
- 玩法：`content:mp`、`content:judgment`、`content:photo`、`content:tutorial`、`content:fanatic`、`content:kill`、`content:speedrun`
- 系统：`content:settings`、`content:save`、`content:audio`、`content:ui`、`content:runtime`、`content:read`、`content:unknown`

少数变量还有 `state:triggered`（是否触发过）、`state:counter`（计数）或 `state:selector`（多选一），一般不用特意搜。

## 组合搜索

- 空格表示“同时满足”：`purpose:complete-collection content:ending` 找全收集里和结局有关的变量。
- `|` 表示同一种标签任选其一：`edit:safe|caution` 同时列出相对安全和需留意的变量。
- 关键词和标签可以混用：`相机 edit:caution`。

## 几个提醒

- `sf.` 是全局系统变量，`f.` 是单个存档变量，名字相同也不是同一个东西。
- 搜出来的只是候选；变量弹窗里的说明和取值范围才是最终依据。
- 改全局数据后要完全退出游戏再重启；改单个存档后重新读这一格即可。
