# Evolve 自动化脚本（g8hh 简体中文镜像）

适用于 [g8hh Evolve 镜像](https://g8hh.github.io/evolve/) 和自建站点 [evolve.fengbujue.com](https://evolve.fengbujue.com/) 的 Tampermonkey 用户脚本。g8hh 镜像只匹配不含 `index.html` 和查询参数的地址 `https://g8hh.github.io/evolve/`；自建站点匹配 `https://evolve.fengbujue.com/*`。

## 当前版本

安装和自动更新都走 `https://scripts.fengbujue.com/`（Cloudflare Worker 镜像，国内比 GitHub raw 更容易打开）。脚本头里的 `@updateURL` / `@downloadURL` 也指向这里。

- **Evolve 自动化（简体中文版）** `3.3.1.152-zh.13`：[安装脚本](https://scripts.fengbujue.com/evolve_automation_zh.user.js)（[更新检查](https://scripts.fengbujue.com/evolve_automation_zh.meta.js)）
- **尖塔机甲工具箱** `1.7.0`：[安装脚本](https://scripts.fengbujue.com/spire-mech-kit.user.js)（[更新检查](https://scripts.fengbujue.com/spire-mech-kit.meta.js)）
- **尖塔灵魂石工具箱** `1.2.3`：[安装脚本](https://scripts.fengbujue.com/soul-gem-kit.user.js)（[更新检查](https://scripts.fengbujue.com/soul-gem-kit.meta.js)）
- **禁食工具箱** `1.0.2`：[安装脚本](https://scripts.fengbujue.com/fasting-kit.user.js)（[更新检查](https://scripts.fengbujue.com/fasting-kit.meta.js)）

GitHub raw 备份：[主脚本](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/evolve_automation_zh.user.js)、[机甲](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/spire-mech-kit.user.js)、[灵魂石](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/soul-gem-kit.user.js)、[禁食](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/fasting-kit.user.js)。

## 安装

1. 先安装 Tampermonkey（或其他用户脚本管理器）。
2. 如果已经装着英文版 Vollch Evolve-Automation，请先停用或删除，两个同时开会重复运行。
3. 打开上面的安装链接，按提示安装。这些脚本可以同时开启。已经装过旧版的，用同一条安装链接覆盖即可，之后会从 `scripts.fengbujue.com` 自动检查更新。
4. 打开游戏可用自建站点 [https://evolve.fengbujue.com/](https://evolve.fengbujue.com/)，或不含 `index.html` 和查询参数的 g8hh 镜像地址：[https://g8hh.github.io/evolve/](https://g8hh.github.io/evolve/)。
5. 游戏设置里需要开启「调试模式（expose）」和「预加载标签页内容」，与原版要求相同。

## 说明

中文主脚本基于 [Vollch/Evolve-Automation](https://github.com/Vollch/Evolve-Automation) 3.3.1.152，界面汉化并统一了外观。设置键和导入导出格式与原版兼容，已有设置可以照常导入。zh.12、机甲 1.6.2、灵魂石 1.2.3、禁食 1.0.2 只在脚本头增加了 `evolve.fengbujue.com` 的匹配，功能和上一版相同。

### zh.13 / 机甲 1.7.0 更新（2026-12-03）

- **仙女座船员上限**（舰队设置）：民用船员总需求超过人口 40%（可调）时不再新建带民用船员的舰船，超出的货船/超级货船等经济船按建筑优先级关停；战舰只停建不关停。
- **智能科学家**（岗位设置）：知识上限已够当前可研究科技（×1.1 余量）或知识已满时逐步减少科学家，不够时补满。
- **智能拾荒者**（岗位设置）：伐木工/石工/水晶矿工/拾荒者按边际收益分配；拾荒者按全局产量加成计价，不再被权重 0 排除。
- **自动破知识墙**（政体设置）：可研究的重要科技卡在知识上限超过 60 秒时，按游戏公式判断临时切换技术官僚主义（知识花费 -8%）和/或改任教育家总督能否够到，能就执行，研究完再恢复政体/总督。
- **机甲工具箱 1.7.0**：尖塔解锁即接管四件套建造（不再要求先有机甲实验室/机甲舱），机甲舱解锁后至少自动造 1 座；补给上限付不起机甲舱/泰坦时优先扩补给；补给上限或机库放不下泰坦时自动改造小一号机甲（面板「不够泰坦时降级」「最少机甲舱」）。

这版会直接屏蔽锅巴汉化加在页面右侧的客服、加群和公众号浮窗。设置里的「通用 → 附加界面」有一个默认关闭的「隐藏底栏」开关，打开后会藏掉页面底部的 Evolve 作者和外链栏，并让游戏画面填满原来底栏占据的空间。zh.9 起把灵魂石工具箱、zh.10 起把禁食工具箱从主脚本的绿点美化样式里排除，避免开关错位。

永恒立柱的详情（加成、已立柱/未立柱名单、巨塔段数）从 zh.10 起改为常驻面板：点立柱按钮左上角的「详」小按钮打开，可以滚动，鼠标移开不会消失；点 ✕、面板外空白处或按 Esc 关闭。立柱按钮本身仍是游戏的「嵌入立柱」，脚本不拦截它。悬停说明框里只留一行提示。

尖塔机甲工具箱负责通关后自动换装与补队、搜集机铺满与地狱化升级，以及尖塔四件套（空气净化器、登陆点、登陆营地、机甲舱）的独立建造和供电。四件套由本脚本独立管理，不受主脚本建筑上限和电力控制影响。

从 1.6.0 起自动解体默认开启（只拆效率低于阈值的普通战斗机甲，地狱化战斗机甲和搜集机不会被它拆）；在面板上手动关掉后会记住，刷新后仍是关。各项功能都能识别地狱化机甲：换装和补队不会把地狱化机甲当成不匹配反复拆装，工具箱自己造完机甲后会把游戏蓝图上的「地狱化」勾选还原。另有默认关闭的「地狱化泰坦」选项，补给和灵魂宝石够时换装/补队直接造地狱化泰坦。

尖塔灵魂石工具箱是爬塔时用来拉高灵魂宝石产量的辅助脚本，默认关闭，开始爬塔后可自动启用。开启后会尽量把引诱装置开满、把士兵送进地狱增加巡逻，并接管灵魂宝石三件套和双排桨军舰的供能，避免主脚本抢开关。适时建造默认关闭以节省灵魂宝石；关闭全部掠食者无人机默认开启（只停电、不拆除）。双排桨军舰不会被关掉，补给仍由主脚本的运输船和自动补给管理。

禁食工具箱是禁食剧情专用的辅助脚本，设置存在自己的本地存储里，不会改主脚本配置包。侦测到禁食时会自动启用；手动关掉后，同一局里不会再自动开。默认按人口上限和 1200 人口预留冥想者（余量 3）以保住不死（长生秘辛），并管理血湖炉灶和浸魂器。生命灌注器和煮完自动重置默认关闭。面板挂在职业列表上方。

## 存档与配置

- 游戏存档：[saves/cid-latest-1116-2026.txt](saves/cid-latest-1116-2026.txt)
- 主脚本配置：[saves/cid-settings-1116-2026.json](saves/cid-settings-1116-2026.json)

这份存档和配置是在主脚本、机甲工具箱和灵魂石工具箱都开着时导出的。配置里被灵魂石工具箱临时关掉的开关（例如地狱自动、仙女座舰队，以及三件套和双排桨的供能）已经是关着的。如果需要一份「主脚本全开」的配置，请先关掉灵魂石工具箱、等开关还原后再导出。

## 致谢

主脚本上游来自 TMVictor、Vollch 以及原脚本的各位作者。本仓库是面向 g8hh 镜像的简体中文分支与配套工具箱。
