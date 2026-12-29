# Evolve 自动化脚本（简体中文版） / Evolve Automation (Simplified Chinese)

简体中文 · [English](#english)

适用于放置游戏 [Evolve](https://pmotschmann.github.io/evolve/) 的 Tampermonkey 用户脚本。

---

<a id="中文"></a>

## 中文

[English](#english)

### 简介

本仓库是 [Vollch/Evolve-Automation](https://github.com/Vollch/Evolve-Automation) 的简体中文分支，基于上游 3.3.1.152。主脚本在原版自动化的基础上做了界面汉化和外观统一（主界面圆点开关、微软雅黑字体等），设置键和导入导出格式与原版兼容，已有设置可以照常导入。

脚本适用于 [g8hh Evolve 镜像](https://g8hh.github.io/evolve/) 和自建站点 [evolve.fengbujue.com](https://evolve.fengbujue.com/)。g8hh 镜像只匹配不含 `index.html` 和查询参数的地址 `https://g8hh.github.io/evolve/`；自建站点匹配 `https://evolve.fengbujue.com/*`。

另外附带三个配套工具箱，可以和主脚本同时开启。

### 当前版本与下载

安装和自动更新都走 [scripts.fengbujue.com](https://scripts.fengbujue.com/)（Cloudflare Worker 镜像，国内比 GitHub raw 更容易打开）。脚本头里的 `@updateURL` / `@downloadURL` 也指向这里。

| 脚本 | 版本 | 安装 | 更新检查 | GitHub raw 备份 |
| --- | --- | --- | --- | --- |
| Evolve 自动化（简体中文版） | `3.3.1.152-zh.18` | [安装](https://scripts.fengbujue.com/evolve_automation_zh.user.js) | [.meta.js](https://scripts.fengbujue.com/evolve_automation_zh.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/evolve_automation_zh.user.js) |
| 尖塔机甲工具箱 | `1.8.3` | [安装](https://scripts.fengbujue.com/spire-mech-kit.user.js) | [.meta.js](https://scripts.fengbujue.com/spire-mech-kit.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/spire-mech-kit.user.js) |
| 尖塔灵魂石工具箱 | `1.2.6` | [安装](https://scripts.fengbujue.com/soul-gem-kit.user.js) | [.meta.js](https://scripts.fengbujue.com/soul-gem-kit.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/soul-gem-kit.user.js) |
| 禁食工具箱 | `1.0.2` | [安装](https://scripts.fengbujue.com/fasting-kit.user.js) | [.meta.js](https://scripts.fengbujue.com/fasting-kit.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/fasting-kit.user.js) |

### 安装

1. 先安装 Tampermonkey（或其他用户脚本管理器）。
2. 如果已经装着英文版 Vollch Evolve-Automation，请先停用或删除，两个同时开会重复运行。
3. 打开上面的安装链接，按提示安装。已经装过旧版的，用同一条安装链接覆盖即可，之后会从 `scripts.fengbujue.com` 自动检查更新。
4. 打开游戏可用自建站点 [https://evolve.fengbujue.com/](https://evolve.fengbujue.com/)，或不含 `index.html` 和查询参数的 g8hh 镜像地址：[https://g8hh.github.io/evolve/](https://g8hh.github.io/evolve/)。
5. 游戏设置里需要开启「调试模式（expose）」和「预加载标签页内容」，与原版要求相同。

### 配套工具箱

- **尖塔机甲工具箱（1.8.3）**：负责通关后自动换装与补队、搜集机铺满与地狱化升级，以及尖塔四件套（空气净化器、登陆点、登陆营地、机甲舱）的独立建造和供电。四件套由本工具箱独立管理，不受主脚本建筑上限和电力控制影响；1.7.0 起尖塔解锁后即接管四件套建造，不必先有机甲实验室或机甲舱。自动解体默认开启，只拆效率低于阈值的普通战斗机甲，地狱化战斗机甲和搜集机不会被它拆；手动关掉后会记住。另有默认关闭的「地狱化泰坦」选项。1.8.0 起适配黑暗战神。
- **尖塔灵魂石工具箱（1.2.6）**：爬塔时用来拉高灵魂宝石产量的辅助脚本，默认关闭，开始爬塔后可自动启用。开启后会尽量把引诱装置开满、把士兵送进地狱增加巡逻，并接管主脚本对地狱驻军/巡逻、舰队船员，以及灵魂宝石三件套和双排桨军舰供能的控制，避免主脚本抢开关；关闭后还原。1.2.5 起只在真正爬塔时接管，其他时候交还主脚本。适时建造默认关闭以节省灵魂宝石；关闭全部掠食者无人机默认开启（只停电、不拆除）。补给仍由主脚本的运输船和自动补给管理。
- **禁食工具箱（1.0.2）**：禁食剧情专用的辅助脚本，设置存在自己的本地存储里，不会改主脚本配置。侦测到禁食时会自动启用；手动关掉后，同一局里不会再自动开。默认按人口上限和 1200 人口预留冥想者（余量 3）以保住不死（长生秘辛），并管理血湖炉灶和浸魂器。生命灌注器和煮完自动重置默认关闭。面板挂在职业列表上方。

两个尖塔工具箱都会在需要时临时接管主脚本的部分供电或控制开关，接管期间这些开关的状态可能和你的配置不同，交还后会还原。

### 推荐设置

- 文件：[`settings/recommended-settings.txt`](settings/recommended-settings.txt)（2026-12-29 版）
- Raw 链接：<https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/settings/recommended-settings.txt>

**路线专用配置（zh.18 及以上）**：
- [五星立柱（102条触发器）](settings/pillar-five-settings.txt)：四挑战、动态第二宝库预约、可出征舰队限额；包含普通/终极软泥的条件化科研与资源保留。快速核爆与自动名单默认关，自动进化/自动重置默认关。
- [神化（112条触发器）](settings/apotheosis-settings.txt)：伊甸园及乐土阶段资源保留、枯萎原野/机甲站和伏击→突袭→围攻分阶段条件。适合神化路线，实测炽天使邪恶宇宙；需要在机甲工具箱关闭「搜集机铺满」以优先攻略，灵魂石工具箱保留「乐土自动预留本土兵力」。自动进化/自动重置默认关。初始参数并非各个宇宙和种族的普遍最优解。
- 专用配置导入会整个替换设置；先备份，确认目标后启用自动进化/自动转生。日常使用通用推荐；其原51条触发器不变，启用可执行方案动态舰队限额。主脚本版本升级本身不会覆盖已有设置。

**导入方法**：打开上面的文件，复制全部内容。在游戏里打开脚本设置，把内容粘贴到导入导出文本框，点击「导入脚本设置」（Import Script Settings）。导入会替换当前的脚本设置，建议先用「导出脚本设置」备份一份。

**配置思路**：这是一份长期使用的通用配置，目标是适用于各种玩法、转生类型、种族和宇宙，不针对某一局调优；遇到特定情况需要调整时，用覆盖（Override）来处理。文件中的要点：

- 默认转生类型为飞升（`prestigeType` = `ascension`），并开启「等待立柱（Pillar）」（`prestigeAscensionPillar` = `true`）。
- 进化队列为空（`evolutionQueue` = `[]`），进化目标为自动（`userEvolutionTarget` = `auto`）。
- 开启四个挑战：禁止锻造、禁止贸易、禁止质粒、禁止 CRISPR（`challenge_craft`、`challenge_trade`、`challenge_plasmid`、`challenge_crispr` 均为 `true`）。
- 近期调整：触发器 50 的条件改为传送门宝库（portal vault）数量 ≥ 1（原来是灵魂吸引装置 ≥ 10）；新增覆盖 `batinterstellar-thermal_collector`，当转生类型为飞升时自动建造热能收集器。

文件里的开关状态只是导出时的状态。主界面上的开关可以随时自行打开或关闭，不必和文件保持一致。

另外，这份配置里有一条覆盖使用了 Eval（邪恶宇宙下的地狱驻军），导入时脚本可能提示设置中包含可执行代码。这是配置本身的一部分，只读取游戏状态来计算驻军数量。

### 存档与旧配置

- 游戏存档：[saves/cid-latest-1116-2026.txt](saves/cid-latest-1116-2026.txt)
- 旧版主脚本配置：[saves/cid-settings-1116-2026.json](saves/cid-settings-1116-2026.json)

这份存档和配置是 2026-11-16 在主脚本、机甲工具箱和灵魂石工具箱都开着时导出的。配置里被灵魂石工具箱临时关掉的开关（例如地狱自动、仙女座舰队，以及三件套和双排桨的供能）已经是关着的。日常使用建议用上面的[推荐设置](#推荐设置)。

### 界面说明

- 脚本会屏蔽锅巴汉化加在页面右侧的客服、加群和公众号浮窗。设置里的「通用 → 附加界面」有一个默认关闭的「隐藏底栏」开关，打开后会藏掉页面底部的 Evolve 作者和外链栏，并让游戏画面填满原来底栏占据的空间。
- zh.9 起把灵魂石工具箱、zh.10 起把禁食工具箱从主脚本的绿点美化样式里排除，避免开关错位。
- 永恒立柱的详情（加成、已立柱/未立柱名单、巨塔段数）从 zh.10 起是常驻面板：点立柱按钮左上角的「详」小按钮打开，可以滚动，鼠标移开不会消失；点 ✕、面板外空白处或按 Esc 关闭。立柱按钮本身仍是游戏的「嵌入立柱」，脚本不拦截它。

### 更新日志

**zh.18 / 机甲 1.8.3 / 灵魂石 1.2.6（2026-12-29）**
- 主脚本：新增可选舰队动态上限。复用实际可出征组合、在线舰船及各有用星系防御规划，满足时暂停自动造舰和非必要造舰触发器；战力或防御不足时恢复。保留手动建造、必要链式触发器及原船员上限。
- 主脚本：新增 `PillarVaultReady` 条件，依据实际折扣成本、容量和产量预约第二宝库；容量不足时请求扩容。折扣炮弹虫同刻自然 A/B 中完成宝库与法典提前约324游戏日，省一次山铜仓储扩配；标准成本对照持平。此项需使用新版触发器。
- 主脚本：修复稀疏触发器 ID 新增冲突，新增执行顺序/卡点诊断和可选实际表格顺序链式判断；既有顺序不自动重排。
- 主脚本：独立可选五星立柱模式；真实五星后才允许目标重置。自动63族名单（实验）及五星后快速核爆默认关闭，后者会跳过本轮飞升奖励并排除额外挑战。特殊种族仍须手动选择相应路线。
- 机甲工具箱：目标营地/机甲舱因补给仓容买不起时，先尝试可扩仓的登陆点，再回退到净化器。搜集机铺满默认状态保持原样。
- 灵魂石工具箱：乐土堡垒战斗/勘探（elysium 3/4）自动临时预留至少220名本土士兵，高人口按人数比例换算；完成后恢复手动预留值，可关闭。仅在工具箱实际启用时生效。
- 通用推荐配置、102条五星立柱配置、112条神化配置分别提供。专用配置导入后默认暂停自动进化/自动重置；按实际种族、宇宙及目标确认后再打开。

**zh.17（2026-12-18）**
- 突变费用按种族 id 估算：仅 `custom`、`hybrid`（自定义混血槽）、`sludge`、`ultra_sludge` 乘 10。地衣等混血属不再误乘 2；混血槽不再只乘 2（实际为 10）。
- 灵魂石 / 机甲 / 禁食工具箱的面板和日志版本号与脚本头对齐（1.2.5 / 1.8.2 / 1.0.2）。

**zh.16（2026-12-18）**
- 修复仆从在拾荒者岗位隐藏但 force_scavenger 时不会被自动分配为拾荒者的问题。此时拾荒者只分配仆从，不分配普通工人；岗位开关、断点和优先级照常生效。

**zh.15（2026-12-17）**
- 修复展开触发器等设置页时因汉化重复写入导致的卡死：词典里有映射到自身的词条（如 "A.R.P.A."），汉化会把相同的文字再写回一次，写回又触发翻译观察器，形成死循环。现在译文和原文相同时不再写回。

**灵魂石 1.2.5 / 机甲 1.8.2（2026-12-14）**
- 只在爬塔时 / 尖塔解锁后接管主脚本的供电开关，其他时候交还；修复旧版遗留的开关状态。

**机甲 1.8.1（2026-12-10）**
- 黑暗战神下的面板和日志改用战神用语（毒气释放机、地狱之穴、退散）。

**zh.14 / 机甲 1.8.0（2026-12-08）**
- zh.14：黑暗战神自动献祭（默认开）和自动分配技能点（默认关）；许愿详情面板；修复黑暗战神被自动政府切到公司官僚主义；识别许愿获得的独裁者政体，并新增「保留许愿获得的独裁者政体」（默认开）。
- 机甲 1.8.0：适配黑暗战神（魔仆/魔鬼/机械巨魔/魔王）；战力公式改为直接移植游戏代码。

**灵魂石 1.2.4（2026-12-07）**
- 面板控件改为通过面板自身查找，面板尚未挂载时也能正常绑定。

**zh.13 / 机甲 1.7.0（2026-12-03）**
- zh.13：仙女座船员上限；智能科学家、智能拾荒者；知识上限卡住重要科技时自动临时换技术官僚主义或教育家总督。
- 机甲 1.7.0：尖塔解锁即接管四件套建造；机甲舱至少造 1 座；补给或机库放不下泰坦时改造小一号机甲。

**更早版本**
- zh.12、机甲 1.6.2、灵魂石 1.2.3、禁食 1.0.2：只在脚本头增加了 `evolve.fengbujue.com` 的匹配，功能与上一版相同。
- zh.10：永恒立柱详情改为常驻面板。

### 致谢与许可证

主脚本上游是 [Vollch/Evolve-Automation](https://github.com/Vollch/Evolve-Automation)，由 Vollch 维护，更早的版本来自 TMVictor 及原脚本的其他作者（脚本头中列出的 Fafnir、schoeggu、davezatch、Kewne、SkyeAmphi 等）。本仓库是面向中文镜像的简体中文分支和配套工具箱。

本仓库和上游 Vollch/Evolve-Automation 目前都没有附带许可证文件。

---

<a id="english"></a>

## English

[简体中文](#中文)

### About

This repository is a Simplified Chinese fork of [Vollch/Evolve-Automation](https://github.com/Vollch/Evolve-Automation), based on upstream 3.3.1.152. It is a Tampermonkey userscript that automates the idle game [Evolve](https://pmotschmann.github.io/evolve/). The fork translates the script's interface into Chinese and gives it a consistent look (dot-style toggles on the main screen, the Microsoft YaHei font, and so on). Setting keys and the import/export format are the same as upstream, so existing settings can be imported as they are.

The script runs on the [g8hh Evolve mirror](https://g8hh.github.io/evolve/) and on [evolve.fengbujue.com](https://evolve.fengbujue.com/). On g8hh it only matches the exact URL `https://g8hh.github.io/evolve/`, without `index.html` or query parameters; on the self-hosted site it matches `https://evolve.fengbujue.com/*`.

The repository also contains three companion toolboxes that can run alongside the main script.

### Versions and downloads

Installs and automatic updates go through [scripts.fengbujue.com](https://scripts.fengbujue.com/), a Cloudflare Worker mirror that is easier to reach from mainland China than GitHub raw. The `@updateURL` / `@downloadURL` entries in each script header point there too.

| Script | Version | Install | Update check | GitHub raw mirror |
| --- | --- | --- | --- | --- |
| Evolve Automation (Simplified Chinese) | `3.3.1.152-zh.18` | [install](https://scripts.fengbujue.com/evolve_automation_zh.user.js) | [.meta.js](https://scripts.fengbujue.com/evolve_automation_zh.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/evolve_automation_zh.user.js) |
| Spire Mech Toolbox (尖塔机甲工具箱) | `1.8.3` | [install](https://scripts.fengbujue.com/spire-mech-kit.user.js) | [.meta.js](https://scripts.fengbujue.com/spire-mech-kit.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/spire-mech-kit.user.js) |
| Spire Soul Gem Toolbox (尖塔灵魂石工具箱) | `1.2.6` | [install](https://scripts.fengbujue.com/soul-gem-kit.user.js) | [.meta.js](https://scripts.fengbujue.com/soul-gem-kit.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/soul-gem-kit.user.js) |
| Fasting Toolbox (禁食工具箱) | `1.0.2` | [install](https://scripts.fengbujue.com/fasting-kit.user.js) | [.meta.js](https://scripts.fengbujue.com/fasting-kit.meta.js) | [raw](https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/fasting-kit.user.js) |

### Installation

1. Install Tampermonkey or another userscript manager.
2. If you already have the English Vollch Evolve-Automation installed, disable or remove it first; running both makes the automation act twice.
3. Open an install link above and confirm the install. To upgrade an older version, open the same link and overwrite it. After that, updates are checked automatically against `scripts.fengbujue.com`.
4. Play on [https://evolve.fengbujue.com/](https://evolve.fengbujue.com/) or on the g8hh mirror at [https://g8hh.github.io/evolve/](https://g8hh.github.io/evolve/) (without `index.html` or query parameters).
5. In the game settings, turn on "Debug Mode (expose)" and preloading of tab content, as upstream requires.

### Companion toolboxes

- **Spire Mech Toolbox (1.8.3)** handles automatic refits and replacements after clearing the spire, filling up collector mechs and upgrading them to infernal, and independently builds and powers the four spire buildings (air purifier, landing site, landing bay, mech bay). It manages those four itself, ignoring the main script's building limits and power control; since 1.7.0 it takes over building them as soon as the spire unlocks, without needing a mech lab or mech bay first. Auto-scrapping is on by default and only scraps ordinary combat mechs below an efficiency threshold; infernal combat mechs and collectors are never scrapped by it, and turning it off manually is remembered. There is also an "infernal titan" option, off by default. Warlord support was added in 1.8.0.
- **Spire Soul Gem Toolbox (1.2.6)** raises soul gem income while climbing the spire. It is off by default and can enable itself once a climb starts. While on, it keeps attractors running as much as possible and sends soldiers into Hell to add patrols. It also takes over the main script's control of the Hell garrison and patrols, fleet crews, and power for the three soul gem buildings and biremes, so the main script doesn't fight it; everything is restored when it is turned off. Since 1.2.5 it only takes over during an actual climb and hands control back otherwise. Timely building is off by default to save soul gems; turning off all predator drones is on by default (it only cuts their power, it doesn't demolish them). Supply is still handled by the main script's freighters and auto supply.
- **Fasting Toolbox (1.0.2)** is for the Fasting scenario. It keeps its settings in its own local storage and doesn't change the main script's settings. It enables itself when it detects a Fasting run; if you turn it off manually, it won't turn itself back on in the same run. By default it reserves meditators based on the population cap and 1,200 population (with a margin of 3) to keep immortality, and it manages the blood lake stove and soul infuser. Life infusion and automatic reset after cooking are off by default. Its panel sits above the job list.

Both spire toolboxes temporarily take over some of the main script's power or control switches when they need to. While that lasts, those switches may not match your settings; they are restored when the toolbox hands control back.

### Recommended settings


**Route-specific profiles (zh.18+):** [Five-star pillar (102 triggers)](settings/pillar-five-settings.txt) and [Apotheosis (112 triggers)](settings/apotheosis-settings.txt). Import replaces settings, so back up first, verify the intended target/race/universe, then enable auto evolution and auto prestige when ready. The Apotheosis preset was exercised on Seraph in Evil; disable collector fill during progression and keep the soul gem toolbox Elysium reserve option enabled. The general profile preserves the 51 original triggers and enables the optional executable fleet cap. Updating the script itself preserves existing preferences.


- File: [`settings/recommended-settings.txt`](settings/recommended-settings.txt) (version dated 2026-12-16)
- Raw link: <https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/settings/recommended-settings.txt>

**How to import:** Open the file and copy all of its contents. In the game, open the script settings, paste the contents into the import/export text box, and click "Import Script Settings" (导入脚本设置). Importing replaces your current script settings, so export a backup first with "Export Script Settings" if you want to keep them.

**What the config is for:** This is a general, long-term config meant to work across playstyles, reset types, races and universes rather than being tuned for one run. Adjustments for specific situations are handled with overrides. Key points in the file:

- The default prestige type is ascension (`prestigeType` = `ascension`), with "Wait for Pillar" enabled (`prestigeAscensionPillar` = `true`).
- The evolution queue is empty (`evolutionQueue` = `[]`), and the evolution target is automatic (`userEvolutionTarget` = `auto`).
- Four challenges are enabled: no craft, no trade, no plasmids and no CRISPR (`challenge_craft`, `challenge_trade`, `challenge_plasmid` and `challenge_crispr` are all `true`).
- Recent changes: trigger 50 now requires at least 1 portal vault (it previously required 10 soul attractors), and a new override, `batinterstellar-thermal_collector`, turns on auto-build for the thermal collector when the reset type is ascension.

The switch states in the file are just how things stood when it was exported. You can turn switches on the main interface on or off whenever you like; they don't have to match the file.

One override in this config uses Eval (the Hell garrison in the evil universe). When importing, the script may warn that the settings contain executable code. That code is part of the config and only reads the game state to work out the garrison size.

### Save and older settings

- Game save: [saves/cid-latest-1116-2026.txt](saves/cid-latest-1116-2026.txt)
- Older main script settings: [saves/cid-settings-1116-2026.json](saves/cid-settings-1116-2026.json)

These were exported on 2026-11-16 with the main script, the mech toolbox and the soul gem toolbox all running. Switches that the soul gem toolbox had temporarily turned off (such as auto Hell, the Andromeda fleet, and power for the three soul gem buildings and biremes) were already off in that export. For everyday use, prefer the [recommended settings](#recommended-settings) above.

### Interface notes

- The script hides the customer service, group chat and official account widgets that the 锅巴 (Guoba) Chinese translation adds on the right side of the page. Under "General → Additional UI" there is a "hide bottom bar" switch, off by default, which hides the Evolve credits and external links bar at the bottom and lets the game fill that space.
- Since zh.9 (soul gem toolbox) and zh.10 (fasting toolbox), the toolboxes are excluded from the main script's green-dot toggle styling so their switches don't get misaligned.
- Since zh.10, the Eternal Pillar details (bonuses, races with and without a pillar, tower segments) open in a panel that stays open: click the small "详" button at the top left of the pillar button. The panel scrolls and doesn't disappear when the mouse moves away; close it with ✕, by clicking outside it, or with Esc. The pillar button itself is still the game's own "embed pillar" button, and the script doesn't intercept it.

### Changelog

**zh.18 / Mech 1.8.3 / Soul gem 1.2.6 (2026-12-29)**
- Optional fleet cap based on the executable assault/coverage plan; manual queues and required chained triggers remain untouched.
- Dynamic second-vault reservation uses actual discounted cost, storage capacity and production. Discounted Bombardier A/B completed vault 2 and Codex about 324 game days earlier at equal game ticks, saving one Orichalcum crate expansion; standard-cost comparison was tied.
- Unique trigger IDs, actual-order diagnostics and optional strict chain predecessor; no automatic reordering.
- Optional strict five-star pillar mode; roster selection (experimental) and fast MAD after a five-star pillar are off by default. MAD skips the current ascension reward and excludes extra challenges; special races require manual route selection.
- Mech toolbox tries a capacity-expanding landing port when the priority build is blocked; collector preference unchanged.
- Soul gem toolbox temporarily reserves at least 220 home troops (scaled for high population) only during Elysium fortress/scouting stages; automatically reverts to the manual reserve later. Optional switch.
- Separate general, 102-trigger pillar and 112-trigger Apotheosis profiles. Route-specific profiles have auto evolution and auto prestige disabled until the player verifies the target.

**zh.17 (2026-12-18)**
- Mutation cost is estimated from the species id: only `custom`, `hybrid` (custom hybrid slot), `sludge`, and `ultra_sludge` are multiplied by 10. Hybrid-genus races such as lichen are no longer multiplied by 2; the hybrid slot is no longer multiplied by 2 (the game uses 10).
- Soul gem / mech / fasting toolbox panel and log versions now match the script headers (1.2.5 / 1.8.2 / 1.0.2).

**zh.16 (2026-12-18)**
- Fixed servants not being automatically assigned to the scavenger job when the scavenger job is hidden but force_scavenger is active. In that case only servants are assigned to scavenging, never ordinary workers; the job toggle, breakpoints and priority still apply.

**zh.15 (2026-12-17)**
- Fixed the settings page freezing when expanding triggers and other large sections. Some dictionary entries map to themselves (such as "A.R.P.A."), and the translation wrote the same text back, which retriggered the translation observer and looped forever. Text is now only written back when the translation differs from the original.

**Soul gem 1.2.5 / Mech 1.8.2 (2026-12-14)**
- The toolboxes now take over the main script's power switches only while climbing / once the spire is unlocked, and hand them back otherwise; leftover switch states from older versions are repaired.

**Mech 1.8.1 (2026-12-10)**
- The panel and log use Warlord terminology in Warlord runs.

**zh.14 / Mech 1.8.0 (2026-12-08)**
- zh.14: automatic sacrifice (on by default) and automatic skill point spending (off by default) for the Warlord's evil throne; a wish details panel; fixed the auto government switching the Warlord to corporatism; wishes that grant the dictator government are now recognized, with a new "keep dictator government from wishes" option (on by default).
- Mech 1.8.0: Warlord support; the combat rating formula is now ported directly from the game code.

**Soul gem 1.2.4 (2026-12-07)**
- Panel controls are now looked up within the panel itself, so they bind correctly even before the panel is attached.

**zh.13 / Mech 1.7.0 (2026-12-03)**
- zh.13: Andromeda crew limit; smart scientists and smart scavengers; temporary switch to technocracy or an educator governor when the knowledge cap blocks an important research.
- Mech 1.7.0: takes over the four spire buildings as soon as the spire unlocks; builds at least one mech bay; builds a smaller mech when supply or hangar space can't fit a titan.

**Earlier**
- zh.12, mech 1.6.2, soul gem 1.2.3, fasting 1.0.2: only added the `evolve.fengbujue.com` match to the script headers; no functional changes.
- zh.10: Eternal Pillar details moved to a persistent panel.

### Credits and license

The main script comes from [Vollch/Evolve-Automation](https://github.com/Vollch/Evolve-Automation), maintained by Vollch; earlier versions were written by TMVictor and the other original authors listed in the script header (Fafnir, schoeggu, davezatch, Kewne, SkyeAmphi and others). This repository is a Simplified Chinese fork for the Chinese mirror, plus the companion toolboxes.

Neither this repository nor upstream Vollch/Evolve-Automation currently includes a license file.
