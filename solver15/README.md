# 潮汐 · 水之统治者 T15 本机求解器 5.4.0

作者 · 菲比 × Codex

[下载 Windows x64 单文件程序](https://github.com/accleracter/Browndust2-battletools/releases/download/v5.4.0/Tide-T15-5.4.0-win-x64.exe) · [所有发行附件](https://github.com/accleracter/Browndust2-battletools/releases/tag/v5.4.0) · [使用说明](使用说明.txt)

本目录用于水之统治者 Lv.15 单队求解。自由编辑器与历代排轴馆仍可从[项目首页](../README.md)下载。求解在本机进行，无需连接游戏。配置保存在当前设备，导出 JSON 可在桌面版和网页版之间交换。

## 构建

在仓库根目录使用 Node.js 20 或更高版本。离线网页构建不依赖第三方 npm 包。

```sh
cd solver15
node pack.cjs
```

输出为仓库根目录下的 `dist/Tide-T15-5.4.0.html`。默认构建以装备名称标识按钮，无需游戏素材。若需与发布版相同的图标，可将[原版离线页面](https://github.com/accleracter/Browndust2-battletools/releases/download/v5.4.0/Tide-T15-5.4.0.html)保存在仓库根目录，在 `solver15` 中运行 `node pack.cjs ../Tide-T15-5.4.0.html`。构建工具会验证原始文件 SHA-256 并只读取装备图标数据。

在 Windows x64 上构建桌面程序，请在仓库根目录打开 PowerShell，确保已有 .NET Framework 4.8 和 Node.js。

```powershell
.\solver15\build.ps1
```

如需发布版图标，传入 `-ReleasePage .\Tide-T15-5.4.0.html`。首次构建从 NuGet 下载并校验 Microsoft.Web.WebView2 1.0.3351.48，生成 `dist/Tide-T15-5.4.0-win-x64.exe`。运行时需要 Microsoft Edge WebView2。程序内嵌页面及加载组件，使用者无需另配 SDK 或数据文件。

## 测试

在 `solver15` 目录运行以下命令。测试覆盖首领行动、增益计数、爆发上限、双核装备分配、各路线及 SP 倒推。示例在 [examples](examples/) 中。

```sh
node regression.cjs
node gear-regression.cjs
node route-regression.cjs
node sp-regression.cjs
```

## 模型与范围

- `model.js` 和 `core.js` 负责行动、消耗、增益、伤害与存活复算。`gear.js` 和 `affixes.js` 处理装备与副词条。
- `routes.js` 和 `search.js` 从候选轴出发，搜索站位、技能、顺序和配装。`sp.js` 从末轮回推可用 SP，再逐条模拟替换方案。对比成绩时使用同一套玩家设置。
- `data.json` 与 `routes.json` 为本次模型的参数及初始方案。未包含游戏客户端、账号、个人存档或完整游戏数据库。
- 采用满收藏、满好感、满觉醒、必暴和默认关闭黛安娜减伤潜能的假设。精炼取整、伤害结算、召唤物属性与增益判定可能和实战存在偏差。

本项目为非官方玩家工具。原创代码与说明适用仓库的 [MIT 许可证](../LICENSE)。游戏相关名称、图示和第三方组件归各自权利人所有。WebView2 的许可与通知随 SDK 提供，并作为资源嵌入桌面程序。
