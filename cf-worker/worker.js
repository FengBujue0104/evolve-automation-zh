/**
 * Proxy raw GitHub userscripts with Content-Type text/javascript so
 * Tampermonkey @updateURL / @downloadURL can fetch them.
 *
 * Paths:
 *   /                          — index of allowed scripts (HTML summary for browsers, plain text for ?format=txt or non-HTML Accept)
 *   /<name>.user.js            — full script
 *   /<name>.meta.js            — ==UserScript== header only (update check)
 *   /nodeseek/                 — index of NodeSeek scripts
 *   /nodeseek/<name>.user.js   — from FengBujue0104/nodeseek-scripts
 *   /nodeseek/<name>.meta.js
 *   /misc/                     — index of other own scripts (e.g. 知乎摸鱼阅读)
 *   /misc/<name>.user.js       — from FengBujue0104/userscripts
 *   /misc/<name>.meta.js
 *   /third-party/<id>.meta.js  — ==UserScript== header of a whitelisted third-party
 *                                script, fetched from its original URL (header only,
 *                                the code itself is never rehosted)
 */

export const SCRIPTS = Object.freeze([
  "evolve_automation_zh.user.js",
  "spire-mech-kit.user.js",
  "soul-gem-kit.user.js",
  "fasting-kit.user.js",
]);

const ALLOWED = new Set(SCRIPTS);

// Second repo, served under /nodeseek/. Evolve paths above are unaffected.
const NODESEEK_PREFIX = "/nodeseek/";
export const NODESEEK_SCRIPTS = Object.freeze([
  "nodeseek-hotlist.user.js",
  "nodeseek-pro-max.user.js",
  "nodeseek-level1.user.js",
]);
const NODESEEK_ALLOWED = new Set(NODESEEK_SCRIPTS);

// Third repo, served under /misc/: the user's own scripts that are neither Evolve nor NodeSeek.
const MISC_PREFIX = "/misc/";
export const MISC_SCRIPTS = Object.freeze([
  "zhihu-moyu.user.js",
]);
const MISC_ALLOWED = new Set(MISC_SCRIPTS);

// Third-party scripts: listed on the index with install links to the original URLs.
// Only their ==UserScript== header is served, via /third-party/<id>.meta.js, for version checks.
const THIRD_PARTY_PREFIX = "/third-party/";
export const THIRD_PARTY = Object.freeze([
  {
    id: "bilibili-evolved",
    installUrl: "https://raw.githubusercontent.com/the1812/Bilibili-Evolved/preview/dist/bilibili-evolved.preview.user.js",
    headerUrl: "https://raw.githubusercontent.com/the1812/Bilibili-Evolved/preview/dist/bilibili-evolved.preview.user.js",
    source: "GitHub · the1812/Bilibili-Evolved",
  },
  {
    id: "baiduga",
    installUrl: "https://www.dadiyouhui02.cn/tampermonkey/baiduga.user.js",
    headerUrl: "https://www.dadiyouhui02.cn/tampermonkey/baiduga.user.js",
    source: "dadiyouhui02.cn",
  },
  {
    id: "novel-disguise",
    installUrl: "https://update.greasyfork.org/scripts/499657/%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E7%B2%BE%E7%AE%80%7C%E8%B5%B7%E7%82%B9%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%95%AA%E8%8C%84%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%AC%94%E8%B6%A3%E9%98%81%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85.user.js",
    headerUrl: "https://update.greasyfork.org/scripts/499657/%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E5%B0%8F%E8%AF%B4%E9%A1%B5%E9%9D%A2%E7%B2%BE%E7%AE%80%7C%E8%B5%B7%E7%82%B9%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%95%AA%E8%8C%84%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85%7C%E7%AC%94%E8%B6%A3%E9%98%81%E9%A1%B5%E9%9D%A2%E4%BC%AA%E8%A3%85.meta.js",
    source: "Greasy Fork · 499657",
  },
  {
    id: "zhihu-enhancement",
    installUrl: "https://update.greasyfork.org/scripts/419081/%E7%9F%A5%E4%B9%8E%E5%A2%9E%E5%BC%BA.user.js",
    headerUrl: "https://update.greasyfork.org/scripts/419081/%E7%9F%A5%E4%B9%8E%E5%A2%9E%E5%BC%BA.meta.js",
    source: "Greasy Fork · 419081",
  },
]);
const THIRD_PARTY_BY_ID = new Map(THIRD_PARTY.map((t) => [t.id, t]));

export function extractMeta(source) {
  const match = String(source).match(
    /^[\s\S]*?(\/\/\s*==UserScript==[\s\S]*?\/\/\s*==\/UserScript==)/,
  );
  return match ? match[1] + "\n" : null;
}

function scriptNameFromPath(pathname, allowed = ALLOWED) {
  let name;
  try {
    name = decodeURIComponent(pathname).replace(/^\/+/, "");
  } catch {
    return null;
  }
  if (name.includes("/") || name.includes("\\") || name.includes("..")) return null;
  if (name.endsWith(".meta.js")) {
    const user = name.slice(0, -".meta.js".length) + ".user.js";
    return allowed.has(user) ? { file: user, metaOnly: true } : null;
  }
  if (name.endsWith(".user.js") && allowed.has(name)) {
    return { file: name, metaOnly: false };
  }
  return null;
}

function corsHeaders(extra = {}) {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Max-Age": "86400",
    ...extra,
  };
}

function textResponse(status, body, extraHeaders = {}) {
  return new Response(body, {
    status,
    headers: corsHeaders({
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    }),
  });
}

function jsResponse(body, filename, { cacheSeconds = 300 } = {}) {
  return new Response(body, {
    status: 200,
    headers: corsHeaders({
      "Content-Type": "text/javascript; charset=utf-8",
      "Content-Disposition": `inline; filename="${filename}"`,
      "Cache-Control": `public, max-age=${cacheSeconds}`,
      "X-Content-Type-Options": "nosniff",
    }),
  });
}

// ---- HTML summary page (GET / for browsers) ----
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

function headerValue(meta, key) {
  if (!meta) return "";
  const zh = meta.match(new RegExp("^\\s*//\\s*@" + key + ":zh(?:-CN)?\\s+(.+?)\\s*$", "mi"));
  if (zh) return zh[1];
  const m = meta.match(new RegExp("^\\s*//\\s*@" + key + "\\s+(.+?)\\s*$", "m"));
  return m ? m[1] : "";
}

const UPSTREAM_UA = "evolve-scripts-cf-worker/1.0 (+https://github.com/FengBujue0104/evolve-automation-zh)";
// Some third-party hosts (dadiyouhui02.cn) reject non-browser user agents.
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

async function fetchMeta(fetchImpl, upstream, { ua = UPSTREAM_UA, cacheTtl = 300 } = {}) {
  try {
    const res = await fetchImpl(upstream, {
      headers: { "User-Agent": ua, Accept: "text/plain, application/javascript, */*" },
      redirect: "follow",
      cf: { cacheTtl, cacheEverything: true },
    });
    if (res.ok) return extractMeta(await res.text());
  } catch {
    // fall through
  }
  return null;
}

async function loadScriptInfo(fetchImpl, owner, repo, ref, file, prefix) {
  const upstream = `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${file}`;
  const meta = await fetchMeta(fetchImpl, upstream);
  return {
    file,
    path: prefix + file,
    metaPath: prefix + file.replace(/\.user\.js$/, ".meta.js"),
    name: headerValue(meta, "name") || file.replace(/\.user\.js$/, ""),
    version: headerValue(meta, "version"),
    description: headerValue(meta, "description"),
    author: headerValue(meta, "author"),
  };
}

async function loadThirdPartyInfo(fetchImpl, t) {
  const meta = await fetchMeta(fetchImpl, t.headerUrl, { ua: BROWSER_UA, cacheTtl: 120 });
  return {
    id: t.id,
    file: t.id,
    path: t.installUrl,
    metaPath: `${THIRD_PARTY_PREFIX}${t.id}.meta.js`,
    name: headerValue(meta, "name") || t.id,
    version: headerValue(meta, "version"),
    description: headerValue(meta, "description"),
    author: headerValue(meta, "author"),
    source: t.source,
    external: true,
  };
}

function cardHtml(s, cat) {
  const desc = s.description
    ? `<p class="desc">${esc(s.description)}</p>`
    : "";
  const ver = s.version ? `<span class="ver">v${esc(s.version)}</span>` : `<span class="ver muted">版本未知</span>`;
  const fileLabel = s.external ? `原作者地址 · ${s.source}` : s.path.replace(/^\//, "");
  const author = s.author ? `<span class="author">作者：${esc(s.author)}</span>` : "";
  const ext = s.external ? ` target="_blank" rel="noopener"` : "";
  return `<article class="card" data-script data-cat="${esc(cat)}" data-name="${esc(s.name)}" data-path="${esc(s.path)}" data-meta="${esc(s.metaPath)}" data-version="${esc(s.version)}">
  <div class="card-head"><h3>${esc(s.name)}</h3>${ver}</div>
  <code class="file">${esc(fileLabel)}</code>${author ? "\n  " + author : ""}
  ${desc}
  <div class="actions">
    <a class="btn" href="${esc(s.path)}"${ext}>安装 / 更新</a>
    <a class="link" href="${esc(s.metaPath)}"${s.external ? ' target="_blank" rel="noopener"' : ""}>${s.external ? "脚本头 .meta.js" : ".meta.js"}</a>
    ${s.external ? `<a class="link" href="${esc(s.path)}" target="_blank" rel="noopener">原作者地址 ↗</a>` : ""}
  </div>
</article>`;
}

function catCheckHtml(cat, label, n) {
  return `<div class="cat-check" data-cat-check="${esc(cat)}">
    <div class="chk-head">
      <button type="button" class="bigbtn secondary catbtn" data-check-cat="${esc(cat)}">🔄 检查${esc(label)}更新</button>
      <span class="chk-status" data-cat-status="${esc(cat)}" role="status" aria-live="polite">只检查本类 ${n} 个脚本</span>
    </div>
    <div class="chk-scroll"><table class="chk-table" data-cat-table="${esc(cat)}" hidden>
      <thead><tr><th>脚本</th><th>本页显示</th><th>最新发布</th><th>状态</th><th></th></tr></thead>
      <tbody></tbody>
    </table></div>
    <div class="chk-queue" data-cat-queue="${esc(cat)}" hidden>
      <button type="button" class="bigbtn secondary" data-open-next="${esc(cat)}">依次打开安装页</button>
      <span class="chk-status" data-open-status="${esc(cat)}"></span>
    </div>
  </div>`;
}

function pageHtml(origin, evolve, nodeseek, misc, thirdparty) {
  const section = (id, title, repo, icon, items, label, note = "") => `<section id="${id}">
  <div class="sec-head"><h2><span class="ico">${icon}</span>${title}<span class="count">${items.length} 个脚本</span></h2>
  ${repo ? `<a class="repo" href="https://github.com/FengBujue0104/${repo}" target="_blank" rel="noopener">源码仓库 ↗</a>` : ""}</div>
  ${note ? `<p class="sec-note">${note}</p>` : ""}
  <div class="grid">${items.map((s) => cardHtml(s, id)).join("\n")}</div>
  ${catCheckHtml(id, label, items.length)}
</section>`;
  const total = evolve.length + nodeseek.length + misc.length + thirdparty.length;
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>油猴脚本下载与更新 · scripts.fengbujue.com</title>
<style>
:root{--bg:#f4f6fb;--card:#fff;--text:#1d2333;--muted:#667085;--line:#e4e8f1;--accent:#5b5bd6;--accent2:#8b5cf6;--btn-text:#fff;--chip:#eef0ff;--shadow:0 6px 24px rgba(30,41,80,.08)}
@media (prefers-color-scheme:dark){:root{--bg:#0f1220;--card:#181c2e;--text:#e8eaf3;--muted:#9aa3b8;--line:#272d45;--accent:#8b8bff;--accent2:#b794f6;--chip:#242a45;--shadow:0 6px 24px rgba(0,0,0,.35)}}
*{box-sizing:border-box}
body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",Roboto,sans-serif;background:var(--bg);color:var(--text);line-height:1.6}
a{color:var(--accent)}
.hero{background:linear-gradient(135deg,var(--accent),var(--accent2));color:#fff;padding:48px 20px 56px;text-align:center}
.hero h1{margin:0 0 8px;font-size:clamp(24px,4vw,36px);letter-spacing:.5px}
.hero p{margin:0;opacity:.92}
.hero nav{margin-top:18px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.hero nav a{color:#fff;text-decoration:none;border:1px solid rgba(255,255,255,.55);border-radius:999px;padding:4px 16px;font-size:14px}
.hero nav a:hover{background:rgba(255,255,255,.18)}
main{max-width:1080px;margin:-28px auto 0;padding:0 16px 40px}
.tip{background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);padding:16px 20px;margin-bottom:28px;font-size:15px}
.tip strong{color:var(--accent)}
section{margin-bottom:32px}
.sec-head{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:12px}
.sec-head h2{margin:0;font-size:22px;display:flex;align-items:center;gap:8px}
.ico{font-size:22px}
.count{font-size:13px;font-weight:500;color:var(--muted);background:var(--chip);border-radius:999px;padding:2px 10px}
.repo{font-size:14px;text-decoration:none}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);padding:18px;display:flex;flex-direction:column;gap:8px;transition:transform .15s ease}
.card:hover{transform:translateY(-2px)}
.card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.card h3{margin:0;font-size:18px}
.ver{flex:none;font-size:12px;font-weight:600;color:var(--accent);background:var(--chip);border-radius:999px;padding:2px 10px;margin-top:3px}
.ver.muted{color:var(--muted)}
.file{font-size:12px;color:var(--muted);word-break:break-all}
.desc{margin:0;font-size:14px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
.actions{margin-top:auto;padding-top:8px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.btn{display:inline-block;background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--btn-text);text-decoration:none;font-weight:600;padding:8px 20px;border-radius:10px}
.btn:hover{filter:brightness(1.08)}
.link{font-size:13px;text-decoration:none}
.link:hover{text-decoration:underline}
.chk{background:var(--card);border:1px solid var(--line);border-radius:14px;box-shadow:var(--shadow);padding:16px 20px;margin-bottom:28px;font-size:15px}
.chk-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.chk h2{margin:0;font-size:18px}
button.bigbtn{border:0;cursor:pointer;font:inherit;font-weight:600;background:linear-gradient(135deg,var(--accent),var(--accent2));color:var(--btn-text);padding:9px 22px;border-radius:10px}
button.bigbtn:hover{filter:brightness(1.08)}
button.bigbtn:disabled{opacity:.6;cursor:progress}
button.bigbtn.secondary{background:var(--chip);color:var(--accent)}
.chk-status{font-size:14px;color:var(--muted)}
.chk-note{margin:10px 0 0;font-size:13px;color:var(--muted)}
.chk-table{width:100%;border-collapse:collapse;margin-top:12px;font-size:14px}
.chk-table th,.chk-table td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:middle}
.chk-table th{font-size:12px;color:var(--muted);font-weight:600}
.chk-table td.num{white-space:nowrap;font-variant-numeric:tabular-nums}
.st{display:inline-block;font-size:12px;font-weight:600;border-radius:999px;padding:1px 9px;white-space:nowrap}
.st.ok{color:#15803d;background:rgba(34,197,94,.14)}
.st.new{color:#b45309;background:rgba(245,158,11,.18)}
.st.err{color:#b91c1c;background:rgba(239,68,68,.15)}
@media (prefers-color-scheme:dark){.st.ok{color:#86efac}.st.new{color:#fcd34d}.st.err{color:#fca5a5}}
.chk-queue{margin-top:12px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.chk-queue[hidden],.chk-table[hidden]{display:none}
.chk-scroll{overflow-x:auto}
@media (max-width:560px){.chk-table th:nth-child(2),.chk-table td:nth-child(2){display:none}.chk{padding:14px}}
.card .chk-latest{font-size:12px;font-weight:600;color:#b45309;background:rgba(245,158,11,.18);border-radius:999px;padding:2px 10px;margin-top:3px}
@media (prefers-color-scheme:dark){.card .chk-latest{color:#fcd34d}}
.author{font-size:12px;color:var(--muted)}
.sec-note{margin:-4px 0 12px;font-size:13px;color:var(--muted)}
.cat-check{margin-top:14px;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 16px;font-size:14px}
.cat-check .bigbtn{padding:7px 16px;font-size:14px}
.cat-check .chk-queue[hidden],.cat-check .chk-table[hidden]{display:none}
@media (max-width:560px){.cat-check .chk-table th:nth-child(2),.cat-check .chk-table td:nth-child(2){display:none}.cat-check{padding:10px 12px}}
footer{text-align:center;color:var(--muted);font-size:13px;padding:0 16px 32px}
</style>
</head>
<body>
<header class="hero">
  <h1>🐒 油猴脚本下载与更新</h1>
  <p>scripts.fengbujue.com · 共 ${total} 个脚本，版本号自动读取自脚本头</p>
  <nav><a href="#evolve">Evolve</a><a href="#nodeseek">NodeSeek</a><a href="#misc">知乎 / 其他</a><a href="#thirdparty">第三方脚本</a><a href="/?format=txt">纯文本列表</a></nav>
</header>
<main>
<div class="tip"><strong>安装方法：</strong>先在浏览器安装脚本管理器扩展（如 <a href="https://www.tampermonkey.net/" target="_blank" rel="noopener">Tampermonkey</a> 或 <a href="https://violentmonkey.github.io/" target="_blank" rel="noopener">Violentmonkey</a>），再点击脚本卡片上的「安装 / 更新」，在弹出的页面中确认安装。已安装的脚本会通过 <code>.meta.js</code> 自动检查更新，也可以随时再点一次「安装 / 更新」手动更新。</div>
<div class="chk" id="check-all">
  <div class="chk-head">
    <button type="button" class="bigbtn" id="checkAllBtn">🔄 一键检查全部更新</button>
    <span class="chk-status" id="checkAllStatus" role="status" aria-live="polite">点击后重新读取全部 ${total} 个脚本的最新版本</span>
  </div>
  <p class="chk-note">检查会绕过缓存重新读取每个脚本的 <code>.meta.js</code>，列出服务器上最新发布的版本，并和本页加载时显示的版本对比。网页无法读取浏览器里油猴已安装的版本，也无法替油猴执行更新检查；要更新某个脚本，点它的「安装 / 更新」，在油猴弹出的页面中确认。</p>
  <div class="chk-scroll"><table class="chk-table" id="checkAllTable" hidden>
    <thead><tr><th>脚本</th><th>本页显示</th><th>最新发布</th><th>状态</th><th></th></tr></thead>
    <tbody></tbody>
  </table></div>
  <div class="chk-queue" id="checkAllQueue" hidden>
    <button type="button" class="bigbtn secondary" id="openNextBtn">依次打开安装页</button>
    <span class="chk-status" id="openNextStatus"></span>
  </div>
  <noscript><p class="chk-note">此功能需要启用 JavaScript。</p></noscript>
</div>
${section("evolve", "Evolve", "evolve-automation-zh", "🧬", evolve, " Evolve ")}
${section("nodeseek", "NodeSeek", "nodeseek-scripts", "💬", nodeseek, " NodeSeek ")}
${section("misc", "知乎 / 其他", "userscripts", "🧩", misc, "本类")}
${section("thirdparty", "第三方脚本", "", "🔗", thirdparty, "第三方", "这些脚本由其他作者维护，本站不转存代码；「安装 / 更新」直接打开原作者的发布地址。版本检查由本站服务器读取原地址的脚本头。")}
</main>
<footer>脚本文件由 GitHub 仓库自动同步 · <a href="${esc(origin)}/nodeseek/">NodeSeek 纯文本列表</a></footer>
<script>
(function () {
  if (!window.fetch) return;
  var allCards = Array.prototype.slice.call(document.querySelectorAll("[data-script]"));

  function metaVersion(text) {
    var block = String(text).match(/\\/\\/\\s*==UserScript==[\\s\\S]*?\\/\\/\\s*==\\/UserScript==/);
    var m = (block ? block[0] : "").match(/^\\s*\\/\\/\\s*@version\\s+(\\S+)/m);
    return m ? m[1] : "";
  }
  function cell(tag, text, cls) {
    var el = document.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }
  function fetchOne(card) {
    var url = card.getAttribute("data-meta") + "?_=" + Date.now() + "-" + Math.random().toString(36).slice(2);
    return fetch(url, { cache: "no-store", credentials: "omit" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.text();
    }).then(function (t) {
      var v = metaVersion(t);
      if (!v) throw new Error("未找到版本号");
      return { card: card, latest: v };
    }).catch(function (e) {
      return { card: card, error: e && e.message ? e.message : String(e) };
    });
  }
  function hh(n) { return (n < 10 ? "0" : "") + n; }

  // One checker per panel: the global "check all" panel and one per category.
  function makeChecker(btn, statusEl, table, queue, nextBtn, nextStatus, cards) {
    if (!btn) return;
    var tbody = table.querySelector("tbody");
    var queueItems = [], queuePos = 0;
    function render(results) {
      tbody.textContent = "";
      var changed = 0, errors = 0;
      queueItems = [];
      results.forEach(function (res) {
        var card = res.card;
        var name = card.getAttribute("data-name");
        var shown = card.getAttribute("data-version") || "";
        var tr = document.createElement("tr");
        var nameTd = cell("td");
        nameTd.appendChild(cell("div", name));
        tr.appendChild(nameTd);
        tr.appendChild(cell("td", shown ? "v" + shown : "未知", "num"));
        var st = document.createElement("span");
        st.className = "st";
        if (res.error) {
          errors++;
          tr.appendChild(cell("td", "—", "num"));
          st.className += " err";
          st.textContent = "检查失败（" + res.error + "）";
        } else {
          tr.appendChild(cell("td", "v" + res.latest, "num"));
          if (shown && shown !== res.latest) {
            changed++;
            st.className += " new";
            st.textContent = "有新版本";
            var old = card.querySelector(".chk-latest");
            if (old) old.remove();
            var badge = cell("span", "最新 v" + res.latest, "chk-latest");
            card.querySelector(".card-head").appendChild(badge);
          } else {
            st.className += " ok";
            st.textContent = shown ? "与本页一致" : "已读取";
            var ob = card.querySelector(".chk-latest");
            if (ob) ob.remove();
          }
        }
        var stTd = cell("td");
        stTd.appendChild(st);
        tr.appendChild(stTd);
        var actTd = cell("td");
        var a = cell("a", "安装 / 更新", "link");
        a.href = card.getAttribute("data-path");
        a.target = "_blank";
        a.rel = "noopener";
        actTd.appendChild(a);
        tr.appendChild(actTd);
        tbody.appendChild(tr);
        queueItems.push({ name: name, path: card.getAttribute("data-path") });
      });
      table.hidden = false;
      queue.hidden = false;
      queuePos = 0;
      updateQueue();
      var t = new Date();
      var msg = "检查完成（" + hh(t.getHours()) + ":" + hh(t.getMinutes()) + ":" + hh(t.getSeconds()) + "）：共 " + results.length + " 个脚本";
      msg += changed ? "，" + changed + " 个有新版本（比本页加载时更新）" : "，最新发布版本都与本页显示一致";
      if (errors) msg += "，" + errors + " 个检查失败";
      statusEl.textContent = msg;
    }
    function updateQueue() {
      if (queuePos >= queueItems.length) {
        nextBtn.textContent = "重新从头依次打开";
        nextStatus.textContent = "已依次打开全部 " + queueItems.length + " 个安装页";
      } else {
        nextBtn.textContent = "打开下一个安装页（" + (queuePos + 1) + "/" + queueItems.length + "）";
        nextStatus.textContent = "下一个：" + queueItems[queuePos].name + "。每次点击只打开一个，避免浏览器拦截弹窗。";
      }
    }
    nextBtn.addEventListener("click", function () {
      if (!queueItems.length) return;
      if (queuePos >= queueItems.length) queuePos = 0;
      var item = queueItems[queuePos++];
      var w = window.open(item.path, "_blank");
      if (w) { try { w.opener = null; } catch (e) {} }
      updateQueue();
      if (!w) nextStatus.textContent = "浏览器拦截了弹窗，请允许本站弹出窗口，或直接点表格里的「安装 / 更新」。";
    });
    btn.addEventListener("click", function () {
      btn.disabled = true;
      statusEl.textContent = "正在检查 " + cards.length + " 个脚本…";
      Promise.all(cards.map(fetchOne)).then(function (results) {
        render(results);
      }).catch(function (e) {
        statusEl.textContent = "检查出错：" + e;
      }).then(function () {
        btn.disabled = false;
      });
    });
  }

  makeChecker(
    document.getElementById("checkAllBtn"),
    document.getElementById("checkAllStatus"),
    document.getElementById("checkAllTable"),
    document.getElementById("checkAllQueue"),
    document.getElementById("openNextBtn"),
    document.getElementById("openNextStatus"),
    allCards
  );
  Array.prototype.forEach.call(document.querySelectorAll("[data-check-cat]"), function (btn) {
    var cat = btn.getAttribute("data-check-cat");
    var cards = allCards.filter(function (c) { return c.getAttribute("data-cat") === cat; });
    makeChecker(
      btn,
      document.querySelector('[data-cat-status="' + cat + '"]'),
      document.querySelector('[data-cat-table="' + cat + '"]'),
      document.querySelector('[data-cat-queue="' + cat + '"]'),
      document.querySelector('[data-open-next="' + cat + '"]'),
      document.querySelector('[data-open-status="' + cat + '"]'),
      cards
    );
  });
})();
</script>
</body>
</html>
`;
}

async function htmlIndexResponse(url, env, fetchImpl, method) {
  const owner = env.GITHUB_OWNER || "FengBujue0104";
  const ref = env.GITHUB_REF || "main";
  const nsRef = env.NODESEEK_REF || "main";
  const miscRef = env.MISC_REF || "main";
  const [evolve, nodeseek, misc, thirdparty] = await Promise.all([
    Promise.all(SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.GITHUB_REPO || "evolve-automation-zh", ref, f, "/"))),
    Promise.all(NODESEEK_SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.NODESEEK_REPO || "nodeseek-scripts", nsRef, f, NODESEEK_PREFIX))),
    Promise.all(MISC_SCRIPTS.map((f) => loadScriptInfo(fetchImpl, owner, env.MISC_REPO || "userscripts", miscRef, f, MISC_PREFIX))),
    Promise.all(THIRD_PARTY.map((t) => loadThirdPartyInfo(fetchImpl, t))),
  ]);
  const headers = corsHeaders({
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "public, max-age=60",
    Vary: "Accept",
    "X-Content-Type-Options": "nosniff",
  });
  return new Response(method === "HEAD" ? null : pageHtml(url.origin, evolve, nodeseek, misc, thirdparty), { status: 200, headers });
}

function wantsHtml(request, url) {
  const fmt = url.searchParams.get("format");
  if (fmt === "txt") return false;
  if (fmt === "html") return true;
  return (request.headers.get("Accept") || "").includes("text/html");
}

function indexBody(origin) {
  const lines = [
    "Evolve Automation ZH userscript mirror",
    `source: https://github.com/${"FengBujue0104"}/evolve-automation-zh`,
    "",
    "GET /<name>.user.js   full script",
    "GET /<name>.meta.js   UserScript header only (for @updateURL)",
    "",
  ];
  for (const file of SCRIPTS) {
    const meta = file.replace(/\.user\.js$/, ".meta.js");
    lines.push(`${origin}/${file}`);
    lines.push(`${origin}/${meta}`);
    lines.push("");
  }
  lines.push("Other own scripts (知乎 / 其他), see also " + origin + MISC_PREFIX);
  lines.push("source: https://github.com/FengBujue0104/userscripts");
  lines.push("");
  for (const file of MISC_SCRIPTS) {
    lines.push(`${origin}${MISC_PREFIX}${file}`);
    lines.push(`${origin}${MISC_PREFIX}${file.replace(/\.user\.js$/, ".meta.js")}`);
    lines.push("");
  }
  lines.push("Third-party scripts (第三方脚本, install from the original author URL; header only at /third-party/<id>.meta.js)");
  lines.push("");
  for (const t of THIRD_PARTY) {
    lines.push(t.installUrl);
    lines.push(`${origin}${THIRD_PARTY_PREFIX}${t.id}.meta.js`);
    lines.push("");
  }
  return lines.join("\n");
}

function miscIndexBody(origin) {
  const lines = [
    "Other userscript mirror (知乎 / 其他)",
    "source: https://github.com/FengBujue0104/userscripts",
    "",
  ];
  for (const file of MISC_SCRIPTS) {
    lines.push(`${origin}${MISC_PREFIX}${file}`);
    lines.push(`${origin}${MISC_PREFIX}${file.replace(/\.user\.js$/, ".meta.js")}`);
    lines.push("");
  }
  return lines.join("\n");
}

async function thirdPartyMetaResponse(t, method, fetchImpl) {
  let upstreamRes;
  try {
    upstreamRes = await fetchImpl(t.headerUrl, {
      headers: { "User-Agent": BROWSER_UA, Accept: "text/plain, application/javascript, */*" },
      redirect: "follow",
      cf: { cacheTtl: 120, cacheEverything: true },
    });
  } catch {
    return textResponse(502, `Upstream fetch failed for ${t.id}`);
  }
  if (!upstreamRes.ok) {
    return textResponse(502, `Upstream ${upstreamRes.status} for ${t.id}`);
  }
  const meta = extractMeta(await upstreamRes.text());
  if (!meta) return textResponse(502, `No ==UserScript== header in ${t.id}`);
  const res = jsResponse(meta, `${t.id}.meta.js`, { cacheSeconds: 120 });
  if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
  return res;
}

function nodeseekIndexBody(origin) {
  const lines = [
    "NodeSeek userscript mirror",
    "source: https://github.com/FengBujue0104/nodeseek-scripts",
    "",
  ];
  for (const file of NODESEEK_SCRIPTS) {
    lines.push(`${origin}${NODESEEK_PREFIX}${file}`);
    lines.push(`${origin}${NODESEEK_PREFIX}${file.replace(/\.user\.js$/, ".meta.js")}`);
    lines.push("");
  }
  return lines.join("\n");
}

export async function handleRequest(request, env, { fetchImpl = fetch } = {}) {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();

  if (method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }
  if (method !== "GET" && method !== "HEAD") {
    return textResponse(405, "Method Not Allowed", { Allow: "GET, HEAD, OPTIONS" });
  }

  if (url.pathname === "/" || url.pathname === "") {
    if (wantsHtml(request, url)) {
      return htmlIndexResponse(url, env, fetchImpl, method);
    }
    const body = indexBody(url.origin);
    const res = textResponse(200, body, { "Cache-Control": "public, max-age=60" });
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  if (url.pathname.startsWith(THIRD_PARTY_PREFIX) || url.pathname === "/third-party") {
    const rest = url.pathname.slice(THIRD_PARTY_PREFIX.length);
    const m = rest.match(/^([a-z0-9-]+)\.meta\.js$/);
    const t = m ? THIRD_PARTY_BY_ID.get(m[1]) : null;
    if (!t) return textResponse(404, "Not Found");
    return thirdPartyMetaResponse(t, method, fetchImpl);
  }

  const isMisc = url.pathname.startsWith(MISC_PREFIX) || url.pathname === "/misc";
  if (isMisc && (url.pathname === "/misc" || url.pathname === MISC_PREFIX)) {
    const res = textResponse(200, miscIndexBody(url.origin), { "Cache-Control": "public, max-age=60" });
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  const isNodeseek = url.pathname.startsWith(NODESEEK_PREFIX) || url.pathname === "/nodeseek";
  if (isNodeseek && (url.pathname === "/nodeseek" || url.pathname === NODESEEK_PREFIX)) {
    const res = textResponse(200, nodeseekIndexBody(url.origin), { "Cache-Control": "public, max-age=60" });
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  const parsed = isMisc
    ? scriptNameFromPath(url.pathname.slice(MISC_PREFIX.length), MISC_ALLOWED)
    : isNodeseek
    ? scriptNameFromPath(url.pathname.slice(NODESEEK_PREFIX.length), NODESEEK_ALLOWED)
    : scriptNameFromPath(url.pathname);
  if (!parsed) return textResponse(404, "Not Found");

  const owner = env.GITHUB_OWNER || "FengBujue0104";
  const repo = isMisc
    ? env.MISC_REPO || "userscripts"
    : isNodeseek
    ? env.NODESEEK_REPO || "nodeseek-scripts"
    : env.GITHUB_REPO || "evolve-automation-zh";
  const ref = isMisc ? env.MISC_REF || "main" : isNodeseek ? env.NODESEEK_REF || "main" : env.GITHUB_REF || "main";
  const upstream = `https://raw.githubusercontent.com/${owner}/${repo}/${ref}/${parsed.file}`;

  const upstreamRes = await fetchImpl(upstream, {
    headers: {
      "User-Agent": "evolve-scripts-cf-worker/1.0 (+https://github.com/FengBujue0104/evolve-automation-zh)",
      Accept: "text/plain, application/javascript, */*",
    },
    redirect: "follow",
    cf: { cacheTtl: 300, cacheEverything: true },
  });

  if (!upstreamRes.ok) {
    return textResponse(
      upstreamRes.status === 404 ? 404 : 502,
      `Upstream ${upstreamRes.status} for ${parsed.file}`,
    );
  }

  const source = await upstreamRes.text();
  if (parsed.metaOnly) {
    const meta = extractMeta(source);
    if (!meta) return textResponse(502, `No ==UserScript== header in ${parsed.file}`);
    const filename = parsed.file.replace(/\.user\.js$/, ".meta.js");
    const res = jsResponse(meta, filename);
    if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
    return res;
  }

  const res = jsResponse(source, parsed.file);
  if (method === "HEAD") return new Response(null, { status: 200, headers: res.headers });
  return res;
}

export default {
  async fetch(request, env) {
    return handleRequest(request, env);
  },
};
