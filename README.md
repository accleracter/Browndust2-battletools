# 潮汐 · Browndust2 Battle Tools

## 水之统治者 T15 本机求解器 5.5.0

**[直接下载 Windows 64 位 EXE](https://github.com/accleracter/Browndust2-battletools/releases/latest/download/Tide-T15-win-x64.exe)**　·　[含示例的完整 ZIP](https://github.com/accleracter/Browndust2-battletools/releases/latest/download/Tide-T15.zip)　·　[离线网页版](https://github.com/accleracter/Browndust2-battletools/releases/latest/download/Tide-T15.html)　·　[发布说明](https://github.com/accleracter/Browndust2-battletools/releases/latest)

作者 · 菲比 × Codex

下载 EXE 后双击即可运行，无需配置文件。运行环境为 Windows x64、.NET Framework 4.8 和 Microsoft Edge WebView2 运行时。也可用 Edge 或 Chrome 打开离线 HTML。

**分享给公会成员时，请复制上方的下载链接。** 这些链接会指向最新正式版。带有 `/download/v5.4.0/` 的旧链接仍然下载 5.4.0。已经下载的程序需要手动更新。

5.5.0 会比较内肯专武的 8 种主属性搭配。点专武图标可以锁定一条或两条主属性。求解后展开「手套与专武对比」，可在相同排轴和副词条下核对双核魔力、超杀和关键余量。导入旧结果会保留原配装，重新求解即可启用新规则。

在共用装备里录入武器、项链和手套，按实际持有情况设置专属、服装破度和爆发上限，点击「开始求解」。程序使用本机 CPU 比较双 ET、单 ET 和无 ET 的可用路线，并从 T15 往前检查 SP。结果可导出后复算。限时搜索不保证全局最优，模拟结果请在游戏里核对。

[使用说明](solver15/使用说明.txt)　·　[求解器源码与构建方法](solver15/README.md)

## 自由排轴与历代排轴馆 0.3

**[下载 0.3 玩家包 ZIP](https://github.com/accleracter/Browndust2-battletools/releases/download/v0.3.0/Tide-0.3-Offline.zip)**　·　[只下载自由排轴](https://github.com/accleracter/Browndust2-battletools/releases/download/v0.3.0/Tide.html)　·　[只下载历代排轴馆](https://github.com/accleracter/Browndust2-battletools/releases/download/v0.3.0/Tide-History.html)　·　[发行说明与源码](https://github.com/accleracter/Browndust2-battletools/releases/tag/v0.3.0)

下载玩家包后解压，用 Edge 或 Chrome 打开下面任意一个文件。无需安装、登录或连接游戏。

- **自己排轴**　双击 `Tide.html`，点「新建」从空队开始，也可以用队友发来的 JSON 继续排。
- **看 16 条代表轴**　双击 `Tide-History.html`，点「演示模式」播放每轮出手与站位。点「伤害核算」查看血线和末击，点「逐轮对比」对照两条路线。
- **改一条历史轴**　在排轴馆点「导出排轴」，回到 `Tide.html` 点「导入」。0.3 已支持保留狂潮行动。自由模式按通用规则估算伤害，历史成绩请在排轴馆复算。

在浏览器里编排《棕色尘埃 2》的公会联合战和魔兽追踪者行动。可以从空队开始，自己加角色、写技能、换站位、查 SP 和冷却，也能导入朋友的方案继续改。

**需要旧版专项复算时**，在发行页的 Assets 中下载 Source code (zip)，解压后用 Edge 或 Chrome 打开 [index.html](index.html)，保留全部子目录。

| 入口 | 用途 |
| --- | --- |
| [Tide.html](Tide.html) | 单文件自由排轴，断网可用，包含模板和导出功能 |
| [Tide-History.html](Tide-History.html) | 16 条代表方案、5×5 站位、SP 与增益核对、面板试算。详见[复算说明](history/README.md) |
| [index.html](index.html) | 多文件完整版，包含自由排轴和专项复算入口。保留所有子目录 |
| [replay.html](replay.html) | 旧版水之统治者 T13 / T15 专项模型，复核对应版本的存档 |
| [FORMAT.md](FORMAT.md) | 自由方案、旧回放格式与计算约定 |

## 第一次排轴

1. **从空队开始。** 点击「新建」，选公会联合战或魔兽追踪者。选择空白编队、全普攻练习队、示例轴或复制当前方案。我方行动列可以从 1 轮到 20 轮。
2. **配队。** 点「添加队员」选模板或从零创建。面板、登场回合、一次性费用、每套服装的消耗、冷却、段数、倍率、爆发及多个效果都能编辑。可从其他自由方案中单独借用一名队员。
3. **排动作。** 在每个 T 标签选择服装、爆发或待机。拖动顺位或按上下箭头换序。点姓名后点棋盘可移动或交换，桌面端也可以拖动。点击每行最右侧的伤害或辅助按钮，设置命中数、弱点并核对增益。
4. **设首领事件。** 切到「首领覆盖」画出受击范围。在「回合设置」填入驱散门槛、SP 增减、直伤系数、额外伤害和备注，也可以复制、插入或删除回合。公会战可单独指定兰斯洛特行动。
5. **检查和比较。** 红色标记提示 SP、冷却和指令冲突，保留后续预演。点击「试填普攻位」预览自动草稿，或用「试排顺序」比较本轮两人互换。两种操作都需要点击应用才会写入。可用撤销和重做恢复编辑。

想快速验证站位的作用，可在公会战示例中选 T1 芮彼泰雅，将她从中央移到角落，再看 T3 的预付余量。也可以把 T3 末位的海伦娜上移，比较客栈的目标和明月的冷却时间。

## 给队友看，或让队友继续改

- **可编辑**　「导出方案」或 Ctrl+S 保存 JSON。将 JSON 和单文件版发给队友，对方点「导入」即可修改。JSON 内含阵容、参数、备注和每轮设置，分享前检查自填信息。
- **只看图**　打开「整轴总览」导出 PNG，或打印并另存 PDF。图片的红实框表示命中，红虚框表示额外覆盖。长名称会截断，精确数据以 JSON 为准。
- **保留多个版本**　浏览器本地仅自动保存当前自由草稿。新建、导入或清除浏览数据前，请分别导出重要方案。不同设备、文件位置及浏览器的草稿不保证互通。
- **旧档转入**　自由模式导入历史 JSON 后选一条方案。转换保留可对应的技能、顺序、站位、爆发和面板信息。需补录首领行动与命中部位，历史计算结果不会带入。

## 计算范围

这是非官方练习工具。自由模式提供可修改的示例面板和技能模板，没有捆绑游戏数据库、玩家存档或实战视频。模板不保证符合当前游戏版本。

- 公会联合战提供 5 × 5 棋盘和最多 9 个行动位（含召唤物），魔兽追踪者提供 3 × 4 棋盘和最多 5 个行动位。允许重名和自由编队。召唤物需要自行指定登场时间和费用。
- 自由模型估算直接伤害，按同部位连锁、弱点、属性、暴率折算、增伤和手动系数计算。它不会自动推断真实首领招式、部位护盾、持续伤害、治疗、生存、斩杀阶段、技能联动或跨轮保链。技能标记仅参与计数。兰斯洛特的直接伤害需手填。
- 首次达到生命阈值的动作决定预计击杀和超杀，后续试排不会增加超杀。全轴累计包含继续演练的动作。冲突未解决时结果仅供排查。
- 「试填」按技能列表顺序尝试零爆发服装，保留已有主动技能和待机。「试排」只比较本轮原序和一次两人互换。两者都没有穷举完整战斗。
- 专项复算沿用旧版特定阵容、首领和双 ET 路线约束。它和自由估算有各自的规则，数字不能直接互换。

## 开发与复验

Node.js 20 或更新版本。构建和单元测试只依赖内置模块。

```sh
node --test test/core.test.cjs test/planner.test.cjs test/history.test.cjs
node tools/build.cjs
node tools/build.cjs --check
```

| 代码 | 用途 |
| --- | --- |
| [planner.js](src/planner.js) | 自由排轴结构、校验、按序结算、试填和试排 |
| [teams.js](src/teams.js) | 练习模板和专项档案转换 |
| [editor.js](src/editor.js) 与 [poster.js](src/poster.js) | 编辑、撤销、文件操作、打印及图片 |
| [build.cjs](tools/build.cjs) 和 [history.cjs](tools/history.cjs) | 从本地源码生成两份离线 HTML，并校验生成结果 |
| [history](history/) | 精选方案、历史模型、逐轮核算和演示页面源码 |
| [raid13.js](src/raid13.js)、[raid15.js](src/raid15.js)、[replay.js](src/replay.js) | 两个专项规则快照及其复算入口 |
| [gear.js](src/gear.js) | 独立配装编程接口，输入样例见 [专项测试](test/core.test.cjs) |

修改自由编辑器后重新构建单文件版。静态托管时使用仓库根目录作为站点目录，入口为 index.html。项目无须后端，网页不请求外部接口。

## 授权状态

本项目的原创程序、文档和排轴示例以 [MIT 许可证](LICENSE) 发布。复制或再分发时请保留版权及许可声明。

这是玩家制作的非官方工具，与游戏开发商及发行商无隶属关系。游戏名称、角色与技能名称用于识别适配对象，相关商标和第三方内容的权利归各自权利人所有。
