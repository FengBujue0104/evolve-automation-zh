# Evolve 脚本更新镜像（Cloudflare Worker）

把 GitHub 仓库 `FengBujue0104/evolve-automation-zh` 里的用户脚本按原路径代理出来，并加上 Tampermonkey 需要的 `Content-Type: text/javascript`。`.meta.js` 只返回 `==UserScript==` 头，方便 `@updateURL` 做版本检查。

已部署到自定义域名 **https://scripts.fengbujue.com/**（Worker 名 `evolve-scripts`）。不要把 API token 写进这些文件。一个 Worker 挂全部四个 Evolve 脚本，另在 `/nodeseek/` 下挂三个 NodeSeek 脚本、在 `/misc/` 下挂其他自有脚本（知乎摸鱼阅读），并在首页「第三方脚本」分类列出 4 个第三方脚本（只链接原作者地址，不转存代码）。

## 允许的路径

- `/evolve_automation_zh.user.js` / `.meta.js` — Evolve 自动化（简体中文版）
- `/spire-mech-kit.user.js` / `.meta.js` — 尖塔机甲工具箱
- `/soul-gem-kit.user.js` / `.meta.js` — 尖塔灵魂石工具箱
- `/fasting-kit.user.js` / `.meta.js` — 禁食工具箱

上游：`https://raw.githubusercontent.com/FengBujue0104/evolve-automation-zh/main/<file>`

### NodeSeek 脚本（`/nodeseek/` 前缀，第二个仓库）

同一个 Worker、同一个域名，`/nodeseek/` 下的路径代理 `FengBujue0104/nodeseek-scripts`（`wrangler.toml` 里的 `NODESEEK_REPO` / `NODESEEK_REF`）。上面四个 Evolve 路径和根目录索引不受影响。

- `/nodeseek/` — NodeSeek 脚本索引
- `/nodeseek/nodeseek-hotlist.user.js` / `.meta.js` — NodeSeek 热榜插件
- `/nodeseek/nodeseek-pro-max.user.js` / `.meta.js` — NodeSeek Pro Max（cid 改版）
- `/nodeseek/nodeseek-level1.user.js` / `.meta.js` — NodeSeek 一级及以下标记与屏蔽

上游：`https://raw.githubusercontent.com/FengBujue0104/nodeseek-scripts/main/<file>`。两组白名单互不相通：Evolve 文件名放在 `/nodeseek/` 下、NodeSeek 文件名放在根路径下都返回 404。

本地测试默认从 `/workspace/ns-work/repo` 读取 NodeSeek 脚本，可用 `NODESEEK_DIR=<nodeseek-scripts 克隆目录>` 覆盖。

### 其他自有脚本（`/misc/` 前缀，第三个仓库）

`/misc/` 下的路径代理 `FengBujue0104/userscripts`（`wrangler.toml` 里的 `MISC_REPO` / `MISC_REF`）。

- `/misc/` — 纯文本索引
- `/misc/zhihu-moyu.user.js` / `.meta.js` — 知乎摸鱼阅读

上游：`https://raw.githubusercontent.com/FengBujue0104/userscripts/main/<file>`。本地测试默认从 `/workspace/userscripts-repo` 读取，可用 `MISC_DIR=<克隆目录>` 覆盖。

### 第三方脚本（只列原作者地址）

首页「🔗 第三方脚本」分类列出以下脚本，名称、版本、作者从原地址的脚本头读取；「安装 / 更新」直接打开原作者发布地址，本站不转存它们的代码（`/third-party/<id>.user.js` 返回 404）。

| id | 脚本 | 原作者安装地址 | 读取脚本头的地址 |
| --- | --- | --- | --- |
| `bilibili-evolved` | Bilibili Evolved (Preview) | `https://raw.githubusercontent.com/the1812/Bilibili-Evolved/preview/dist/bilibili-evolved.preview.user.js` | 同安装地址 |
| `baiduga` | 【屏蔽广告】…（百度/谷歌广告屏蔽） | `https://www.dadiyouhui02.cn/tampermonkey/baiduga.user.js` | 同安装地址 |
| `novel-disguise` | 小说页面伪装\|小说页面精简\|… | `https://update.greasyfork.org/scripts/499657/….user.js` | 对应 `.meta.js` |
| `zhihu-enhancement` | 知乎增强 | `https://update.greasyfork.org/scripts/419081/知乎增强.user.js` | 对应 `.meta.js` |

`/third-party/<id>.meta.js` 由 Worker 在服务器端读取上表白名单中的原地址，只返回 `==UserScript==` 头（`text/javascript`，缓存 120 秒），供首页版本检查使用，绕开浏览器跨域限制。不在白名单里的 id 返回 404。请求带浏览器 User-Agent，因为 dadiyouhui02.cn 会拒绝非浏览器 UA（返回 509）。

## 首页的「一键检查全部更新」

浏览器访问 `/` 时返回的 HTML 汇总页，在安装说明下方有「🔄 一键检查全部更新」按钮。点击后页面用带随机参数、`cache: "no-store"` 的请求重新读取全部 12 个脚本的 `.meta.js`（第三方脚本读 `/third-party/<id>.meta.js`），在表格里列出每个脚本「本页显示」和「最新发布」的版本：两者不同标「有新版本」，并在对应卡片上加「最新 vX」标记；读取失败标「检查失败」。

网页无法读取浏览器里油猴已安装的版本，也无法替油猴执行更新检查，所以对比的是页面加载时显示的版本。表格下方的「打开下一个安装页（n/12）」每次点击只在新标签打开一个 `.user.js` 安装页，依次打开全部脚本，避免浏览器拦截多个弹窗。

另外，Evolve、NodeSeek、「知乎 / 其他」、「第三方脚本」每个分类下方各有一个「🔄 检查 … 更新」按钮，只检查本类脚本，并带本类自己的结果表和「依次打开安装页」按钮。纯文本索引（`?format=txt` 或不带 HTML Accept）不受影响。

## 本地测试

```bash
cd cf-worker
npm install
npm test                 # 用本地仓库文件做单元测试
LIVE=1 npm test          # 再走一遍真实 raw.githubusercontent.com
npx wrangler dev --port 8787
BASE_URL=http://127.0.0.1:8787 npm test
```

## 部署

账号里已经有 API token 时，在本目录执行：

```bash
npx wrangler deploy
```

也可以在本机跑 `npx wrangler login`（浏览器/设备码授权），或在仪表盘新建带 Workers 编辑权限的 API token，用环境变量 `CLOUDFLARE_API_TOKEN` 提供，不要写入仓库。

部署成功后，workers.dev 地址会是：

`https://evolve-scripts.fengbujue-startpage-worker.workers.dev/`

**注意：`*.workers.dev` 在中国大陆普遍不可达。** 如果主要给国内用户做更新检查，请把 Worker 绑到已接入 Cloudflare 的 `fengbujue.com` 子域（例如尚空闲的 `scripts.fengbujue.com`），在 `wrangler.toml` 里加上：

```toml
[[routes]]
pattern = "scripts.fengbujue.com"
custom_domain = true
```

自定义域名通常比 `workers.dev` 更容易从国内打开，但 Cloudflare 普通免费线路在大陆仍可能慢或不稳，不保证全国可达。

## 建议写入脚本头的地址（部署并确认可达后再改脚本，现在还没改）

把 `BASE` 换成实际上线地址（自定义域名优先，例如 `https://scripts.fengbujue.com`）：

```
// Evolve 自动化（简体中文版）
// @updateURL    BASE/evolve_automation_zh.meta.js
// @downloadURL  BASE/evolve_automation_zh.user.js

// 尖塔机甲工具箱
// @updateURL    BASE/spire-mech-kit.meta.js
// @downloadURL  BASE/spire-mech-kit.user.js

// 尖塔灵魂石工具箱
// @updateURL    BASE/soul-gem-kit.meta.js
// @downloadURL  BASE/soul-gem-kit.user.js

// 禁食工具箱
// @updateURL    BASE/fasting-kit.meta.js
// @downloadURL  BASE/fasting-kit.user.js
```
